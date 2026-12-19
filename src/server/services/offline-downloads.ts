import { createHash, randomBytes } from "crypto";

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
import type {
  Department,
  Question,
  QuestionOption,
  Subject,
  Topic,
} from "@/types/models";

const TOKEN_TTL_DAYS = 30;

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

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
  const created = await OfflineDownloadTokenModel.create({
    departmentId,
    tokenHash: hashToken(token),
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

async function findDownloadToken(token: string) {
  await connectToDatabase();
  const now = new Date();
  const row = await OfflineDownloadTokenModel.findOneAndUpdate(
    {
      tokenHash: hashToken(token),
      expiresAt: { $gt: now },
      revokedAt: null,
    },
    { $set: { lastUsedAt: now } },
    { new: true }
  )
    .select("departmentId")
    .lean();
  if (!row) return null;

  const department = await DepartmentModel.findOne({
    _id: row.departmentId,
    isActive: true,
  })
    .select("_id")
    .lean();
  return department ? String(row.departmentId) : null;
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
  const raw = await SubjectModel.find(studentSubjectFilter(departmentId))
    .sort({ title: 1 })
    .select("slug title description departmentId durationMin passMark")
    .populate({ path: "department", select: "name" })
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
    department: subject.department?.name ?? "Unassigned",
    topics: subject.topics?.map((topic) => topic.name).join(" · ") ?? "",
    duration: subject.durationMin,
    passMark: subject.passMark,
    tone: "violet" as const,
    questionCount: questionCounts.get(subject.id) ?? 0,
  }));
}

export async function getOfflineSubjects(token: string) {
  const departmentId = await findDownloadToken(token);
  if (!departmentId) return null;
  return getVisibleSubjects(departmentId);
}

export async function getOfflineQuestionPack(token: string, slug: string) {
  const departmentId = await findDownloadToken(token);
  if (!departmentId) return null;

  await connectToDatabase();
  const rawSubject = await SubjectModel.findOne({
    slug,
    ...studentSubjectFilter(departmentId),
  })
    .select("slug title description departmentId durationMin passMark")
    .populate({ path: "department", select: "name" })
    .populate({ path: "topics", select: "name", options: { sort: { name: 1 } } })
    .lean();
  if (!rawSubject) return { unavailable: true as const };

  const subject = normalizeIds(rawSubject) as unknown as PopulatedSubject;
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
