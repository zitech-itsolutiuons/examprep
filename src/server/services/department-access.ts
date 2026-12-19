import { createHash, randomUUID } from "crypto";

import { connectToDatabase, mongoose } from "@/lib/mongoose";
import { normalizeIds } from "@/lib/serialize";
import {
  DepartmentAccessCodeModel,
  DepartmentModel,
  OfflineDownloadTokenModel,
  SubjectModel,
  UserModel,
} from "@/models";
import {
  CODE_TTL_HOURS,
  generateCode,
  normaliseCode,
  sweepExpiredGuests,
} from "@/server/services/guest-access";
import type {
  Department,
  DepartmentAccessCode,
  OfflineDownloadToken,
} from "@/types/models";
import {
  subjectDepartmentFilter,
  subjectDepartmentIds,
} from "@/lib/subject-departments";
import { decryptOfflineDownloadToken } from "@/lib/offline-download-token-encryption";

const SESSION_MS = CODE_TTL_HOURS * 60 * 60 * 1000;

function hashCode(code: string) {
  return createHash("sha256").update(normaliseCode(code)).digest("hex");
}

function toDepartment(row: unknown) {
  return normalizeIds(row) as unknown as Department;
}

export async function listDepartmentAccess(departmentId?: string) {
  await connectToDatabase();
  const departmentFilter = departmentId ? { _id: departmentId } : {};

  const [departmentsRaw, codesRaw, downloadTokensRaw, subjectsRaw, adminsRaw] = await Promise.all([
    DepartmentModel.find(departmentFilter).sort({ name: 1 }).lean(),
    DepartmentAccessCodeModel.find(departmentId ? { departmentId } : {}).sort({
      createdAt: -1,
    }).lean(),
    OfflineDownloadTokenModel.find(departmentId ? { departmentId } : {}).sort({
      createdAt: -1,
    }).lean(),
    SubjectModel.find(departmentId ? subjectDepartmentFilter(departmentId) : {})
      .select("departmentIds departmentId")
      .lean(),
    UserModel.find({
      role: "DEPARTMENT_ADMIN",
      ...(departmentId ? { departmentId } : {}),
    })
      .select("name email departmentId downloadTokenLimit")
      .sort({ name: 1 })
      .lean(),
  ]);

  const departments = departmentsRaw.map(toDepartment);
  const codes = normalizeIds(codesRaw) as unknown as DepartmentAccessCode[];
  const downloadTokens = normalizeIds(downloadTokensRaw) as unknown as OfflineDownloadToken[];
  const admins = normalizeIds(adminsRaw) as unknown as Array<{
    id: string;
    name: string;
    email: string;
    departmentId: string;
    downloadTokenLimit: number;
  }>;
  const subjectCounts = new Map<string, number>();
  for (const subject of subjectsRaw) {
    for (const id of subjectDepartmentIds(subject)) {
      subjectCounts.set(id, (subjectCounts.get(id) ?? 0) + 1);
    }
  }
  const now = new Date();
  const activeTokenCounts = new Map<string, number>();
  for (const token of downloadTokens) {
    if (
      token.revokedAt === null &&
      token.expiresAt.getTime() > now.getTime()
    ) {
      activeTokenCounts.set(
        token.issuedById,
        (activeTokenCounts.get(token.issuedById) ?? 0) + 1
      );
    }
  }

  return departments.map((department) => ({
    ...department,
    subjectCount: subjectCounts.get(department.id) ?? 0,
    admins: admins
      .filter((admin) => admin.departmentId === department.id)
      .map(({ id, name, email, downloadTokenLimit }) => ({
        id,
        name,
        email,
        downloadTokenLimit: downloadTokenLimit ?? 5,
        activeDownloadTokenCount: activeTokenCounts.get(id) ?? 0,
      })),
    codes: codes
      .filter((code) => code.departmentId === department.id)
      .map((code) => ({
        id: code.id,
        codeSuffix: code.codeSuffix,
        createdAt: code.createdAt,
        redeemedAt: code.redeemedAt,
        revokedAt: code.revokedAt,
      })),
    downloadTokens: downloadTokens
      .filter((token) => token.departmentId === department.id)
      .map((token) => ({
        id: token.id,
        token: token.encryptedToken
          ? decryptOfflineDownloadToken(token.encryptedToken)
          : null,
        tokenSuffix: token.tokenSuffix,
        expiresAt: token.expiresAt,
        lastUsedAt: token.lastUsedAt,
        revokedAt: token.revokedAt,
        issuedById: token.issuedById,
      })),
  }));
}

export async function createDepartment(
  input: { name: string; description?: string },
  adminId: string
) {
  await connectToDatabase();

  const baseSlug =
    input.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "department";
  let slug = baseSlug;
  let suffix = 2;
  while (await DepartmentModel.exists({ slug })) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  const department = await DepartmentModel.create({
    name: input.name,
    slug,
    description: input.description?.trim() || null,
    createdById: adminId,
  });

  return toDepartment(department);
}

export async function setDepartmentActive(
  departmentId: string,
  isActive: boolean
): Promise<Department | null> {
  await connectToDatabase();
  const row = await DepartmentModel.findOneAndUpdate(
    { _id: departmentId },
    { $set: { isActive } },
    { new: true }
  ).lean();
  return row ? toDepartment(row) : null;
}

export async function issueDepartmentCode(departmentId: string, adminId: string) {
  await connectToDatabase();
  const department = await DepartmentModel.findOne({ _id: departmentId, isActive: true })
    .select("_id")
    .lean();
  if (!department) return null;

  const code = generateCode();
  const created = await DepartmentAccessCodeModel.create({
    departmentId,
    codeHash: hashCode(code),
    codeSuffix: code.slice(-4),
    issuedById: adminId,
  });

  try {
    await sweepExpiredGuests();
  } catch (error) {
    console.error("[guest] retention sweep failed", error);
  }

  return { id: String(created._id), code };
}

export async function revokeDepartmentCode(departmentId: string, codeId: string) {
  await connectToDatabase();
  const row = await DepartmentAccessCodeModel.findOneAndUpdate(
    { _id: codeId, departmentId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
    { new: true }
  )
    .select("_id")
    .lean();
  return !!row;
}

export async function checkDepartmentCode(input: string) {
  await connectToDatabase();
  const code = await DepartmentAccessCodeModel.findOne({
    codeHash: hashCode(input),
    redeemedAt: null,
    revokedAt: null,
  })
    .select("departmentId")
    .lean();
  if (!code) return false;
  return !!(await DepartmentModel.exists({ _id: code.departmentId, isActive: true }));
}

export type DepartmentRedeemOutcome =
  | {
      ok: true;
      userId: string;
      name: string;
      departmentId: string;
      accessCodeId: string;
      expiresAt: Date;
    }
  | { ok: false };

export async function redeemDepartmentCode(
  input: string,
  displayName: string
): Promise<DepartmentRedeemOutcome> {
  await connectToDatabase();

  const codeHash = hashCode(input);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_MS);
  const suffix = randomUUID().replace(/-/g, "").slice(0, 6);
  const userId = randomUUID();
  let result: DepartmentRedeemOutcome = { ok: false };
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const code = await DepartmentAccessCodeModel.findOne({
        codeHash,
        redeemedAt: null,
        revokedAt: null,
      })
        .session(session)
        .lean();
      if (!code) return;

      const department = await DepartmentModel.findOne({
        _id: code.departmentId,
        isActive: true,
      })
        .select("_id")
        .session(session)
        .lean();
      if (!department) return;

      const claimed = await DepartmentAccessCodeModel.updateOne(
        { _id: code._id, redeemedAt: null, revokedAt: null },
        { $set: { redeemedAt: now, redeemedById: userId } },
        { session }
      );
      if (claimed.matchedCount !== 1) return;

      const name = displayName.trim() || `Guest ${suffix.slice(0, 4)}`;
      await UserModel.create(
        [
          {
            _id: userId,
            name,
            email: `guest-${suffix}@guest.invalid`,
            passwordHash: "!guest-no-login",
            role: "GUEST",
            departmentId: code.departmentId,
            guestAccessCodeId: String(code._id),
            guestExpiresAt: expiresAt,
          },
        ],
        { session }
      );

      result = {
        ok: true,
        userId,
        name,
        departmentId: code.departmentId,
        accessCodeId: String(code._id),
        expiresAt,
      };
    });
  } finally {
    await session.endSession();
  }

  return result;
}

export async function isDepartmentGuestSessionValid(token: {
  id?: string;
  departmentId?: string;
  guestAccessCodeId?: string;
  guestExpiresAt?: number;
}) {
  if (
    !token.id ||
    !token.departmentId ||
    !token.guestAccessCodeId ||
    !token.guestExpiresAt ||
    token.guestExpiresAt <= Date.now()
  ) {
    return false;
  }

  await connectToDatabase();
  const [department, accessCode] = await Promise.all([
    DepartmentModel.exists({ _id: token.departmentId, isActive: true }),
    DepartmentAccessCodeModel.exists({
      _id: token.guestAccessCodeId,
      departmentId: token.departmentId,
      redeemedById: token.id,
      revokedAt: null,
    }),
  ]);

  return !!department && !!accessCode;
}

export async function hasActiveDepartments() {
  await connectToDatabase();
  return !!(await DepartmentModel.exists({ isActive: true }));
}
