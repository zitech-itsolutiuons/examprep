import { createHash } from "crypto";

import { connectToDatabase } from "@/lib/mongoose";
import { normalizeIds } from "@/lib/serialize";
import {
  DepartmentModel,
  OfflineDownloadTokenModel,
  QuestionModel,
  SubjectModel,
  UserModel,
} from "@/models";
import { studentSubjectFilter } from "@/server/services/attempts";
import { countByParent } from "@/server/services/counts";
import { generateOfflineDownloadToken } from "@/lib/offline-download-token";
import { encryptOfflineDownloadToken } from "@/lib/offline-download-token-encryption";
import { subjectDepartmentIds } from "@/lib/subject-departments";
import type {
  Department,
  Question,
  QuestionOption,
  Subject,
  Topic,
} from "@/types/models";

const TOKEN_TTL_DAYS = 30;

type OfflineTokenLookup =
  | { ok: true; departmentId: string }
  | { ok: false; reason: "invalid" | "device-mismatch" };

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

type IssueOfflineDownloadTokenResult =
  | {
      ok: true;
      id: string;
      token: string;
      expiresAt: Date;
    }
  | {
      ok: false;
      reason: "department" | "issuer" | "limit";
    };

export async function issueOfflineDownloadToken(
  departmentId: string,
  issuedById: string
): Promise<IssueOfflineDownloadTokenResult> {
  await connectToDatabase();
  const department = await DepartmentModel.findOne({ _id: departmentId, isActive: true })
    .select("_id")
    .lean();
  if (!department) return { ok: false, reason: "department" };

  const issuer = await UserModel.findOne({ _id: issuedById, isActive: true })
    .select("role departmentId downloadTokenLimit")
    .lean();
  if (!issuer) return { ok: false, reason: "issuer" };
  if (issuer.role !== "ADMIN" && issuer.role !== "DEPARTMENT_ADMIN") {
    return { ok: false, reason: "issuer" };
  }

  if (issuer.role === "DEPARTMENT_ADMIN") {
    if (issuer.departmentId !== departmentId) {
      return { ok: false, reason: "issuer" };
    }

    const limit = issuer.downloadTokenLimit ?? 5;
    const activeCount = await OfflineDownloadTokenModel.countDocuments({
      issuedById,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });
    if (activeCount >= limit) {
      return { ok: false, reason: "limit" };
    }
  }

  const token = generateOfflineDownloadToken();
  const expiresAt = new Date(Date.now() + TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
  const created = await OfflineDownloadTokenModel.create({
    departmentId,
    tokenHash: hashToken(token),
    encryptedToken: encryptOfflineDownloadToken(token),
    tokenSuffix: token.slice(-6),
    expiresAt,
    issuedById,
  });

  return { ok: true, id: String(created._id), token, expiresAt };
}

export async function revokeOfflineDownloadToken(departmentId: string, tokenId: string) {
  await connectToDatabase();
  const row = await OfflineDownloadTokenModel.findOneAndUpdate(
    { _id: tokenId, departmentId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
    { new: true }
  )
    .select("_id")
    .lean();
  return !!row;
}

async function findDownloadToken(token: string, deviceId: string): Promise<OfflineTokenLookup> {
  await connectToDatabase();
  const now = new Date();
  const tokenFilter = {
    tokenHash: hashToken(token),
    expiresAt: { $gt: now },
    revokedAt: null,
  };
  const claimed = await OfflineDownloadTokenModel.findOneAndUpdate(
    {
      ...tokenFilter,
      $or: [{ boundDeviceId: null }, { boundDeviceId: deviceId }],
    },
    { $set: { boundDeviceId: deviceId, lastUsedAt: now } },
    { new: true }
  )
    .select("departmentId")
    .lean();
  if (claimed) {
    const department = await DepartmentModel.findOne({
      _id: claimed.departmentId,
      isActive: true,
    })
      .select("_id")
      .lean();
    return department
      ? { ok: true, departmentId: String(claimed.departmentId) }
      : { ok: false, reason: "invalid" };
  }

  const existing = await OfflineDownloadTokenModel.findOne(tokenFilter)
    .select("departmentId boundDeviceId")
    .lean();
  if (!existing) return { ok: false, reason: "invalid" };
  if (existing.boundDeviceId && existing.boundDeviceId !== deviceId) {
    return { ok: false, reason: "device-mismatch" };
  }

  if (!existing.boundDeviceId) {
    const retry = await OfflineDownloadTokenModel.findOneAndUpdate(
      { ...tokenFilter, boundDeviceId: null },
      { $set: { boundDeviceId: deviceId, lastUsedAt: now } },
      { new: true }
    )
      .select("departmentId boundDeviceId")
      .lean();
    if (!retry) {
      const rechecked = await OfflineDownloadTokenModel.findOne(tokenFilter)
        .select("departmentId boundDeviceId")
        .lean();
      if (!rechecked) return { ok: false, reason: "invalid" };
      if (rechecked.boundDeviceId !== deviceId) {
        return { ok: false, reason: "device-mismatch" };
      }
    }
  }

  const department = await DepartmentModel.findOne({
    _id: existing.departmentId,
    isActive: true,
  })
    .select("_id")
    .lean();
  return department
    ? { ok: true, departmentId: String(existing.departmentId) }
    : { ok: false, reason: "invalid" };
}

type PopulatedSubject = Subject & {
  department?: Pick<Department, "name"> | null;
  topics?: Pick<Topic, "name">[];
};

type PopulatedQuestion = Question & {
  options?: Pick<QuestionOption, "id" | "text" | "isCorrect" | "order">[];
  topic?: Pick<Topic, "name"> | null;
};

async function getVisibleSubjects(departmentId: string) {
  const department = await DepartmentModel.findOne({ _id: departmentId, isActive: true })
    .select("name")
    .lean();
  const raw = await SubjectModel.find(studentSubjectFilter(departmentId))
    .sort({ title: 1 })
    .select("slug title description departmentIds departmentId durationMin passMark")
    .populate({ path: "topics", select: "name", options: { sort: { name: 1 } } })
    .lean();
  const subjects = normalizeIds(raw) as unknown as PopulatedSubject[];
  const questionCounts = await countByParent(
    QuestionModel,
    "subjectId",
    subjects.map((subject) => subject.id),
    { isActive: true }
  );

  return subjects.map((subject) => ({
    id: subject.slug,
    title: subject.title,
    description: subject.description ?? "",
    department: department?.name ?? "Unassigned",
    topics: subject.topics?.map((topic) => topic.name).join(" · ") ?? "",
    duration: subject.durationMin,
    passMark: subject.passMark,
    tone: "violet" as const,
    questionCount: questionCounts.get(subject.id) ?? 0,
  }));
}

export async function getOfflineSubjects(token: string, deviceId: string) {
  const lookup = await findDownloadToken(token, deviceId);
  if (!lookup.ok) return lookup;
  return { ok: true as const, subjects: await getVisibleSubjects(lookup.departmentId) };
}

export async function getOfflineQuestionPack(token: string, deviceId: string, slug: string) {
  const lookup = await findDownloadToken(token, deviceId);
  if (!lookup.ok) return lookup;

  await connectToDatabase();
  const rawSubject = await SubjectModel.findOne({
    slug,
    ...studentSubjectFilter(lookup.departmentId),
  })
    .select("slug title description departmentIds departmentId durationMin passMark")
    .populate({ path: "topics", select: "name", options: { sort: { name: 1 } } })
    .lean();
  if (!rawSubject) return { unavailable: true as const };

  const subject = normalizeIds(rawSubject) as unknown as PopulatedSubject;
  if (!subjectDepartmentIds(subject).includes(lookup.departmentId)) {
    return { unavailable: true as const };
  }
  const rawQuestions = await QuestionModel.find({
    subjectId: subject.id,
    isActive: true,
  })
    .sort({ createdAt: 1, _id: 1 })
    .select("text type explanation")
    .populate({
      path: "options",
      select: "text isCorrect order",
      options: { sort: { order: 1 } },
    })
    .lean();
  const questions = normalizeIds(rawQuestions) as unknown as PopulatedQuestion[];

  return {
    ok: true as const,
    subject: {
      id: subject.slug,
      slug: subject.slug,
      title: subject.title,
      description: subject.description ?? "",
      department: subject.department?.name ?? "Unassigned",
      topics: subject.topics?.map((topic) => topic.name).join(" · ") ?? "",
      duration: subject.durationMin,
      passMark: subject.passMark,
      tone: "violet" as const,
    },
    questions: questions.map((question) => {
      const options = [...(question.options ?? [])].sort((a, b) => a.order - b.order);
      return {
        id: question.id,
        type: question.type,
        text: question.text,
        explanation: question.explanation ?? "",
        options: options.map((option) => ({
          id: option.id,
          text: option.text,
          isCorrect: option.isCorrect,
        })),
      };
    }),
  };
}
