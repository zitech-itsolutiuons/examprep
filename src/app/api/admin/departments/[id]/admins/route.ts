import { NextResponse } from "next/server";

import { connectToDatabase, isDuplicateKeyError } from "@/lib/mongoose";
import { hashPassword } from "@/lib/password";
import { requireApiAdmin } from "@/lib/rbac";
import { conflict, notFound, readJson, validationError } from "@/lib/api";
import { DepartmentModel, UserModel } from "@/models";
import { writeAudit } from "@/server/services/audit";
import { departmentAdminCreateSchema } from "@/server/validators/department";

type Params = { params: { id: string } };

export async function POST(req: Request, { params }: Params) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const parsed = departmentAdminCreateSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);

  await connectToDatabase();

  const department = await DepartmentModel.findOne({
    _id: params.id,
    isActive: true,
  })
    .select("name")
    .lean();
  if (!department) return notFound("Active department");

  const email = parsed.data.email.toLowerCase();
  const existing = await UserModel.exists({ email });
  if (existing) return conflict("An account with this email already exists.");

  let user;
  try {
    user = await UserModel.create({
      name: parsed.data.name,
      email,
      passwordHash: await hashPassword(parsed.data.password),
      role: "DEPARTMENT_ADMIN",
      departmentId: params.id,
      downloadTokenLimit: parsed.data.downloadTokenLimit,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return conflict("An account with this email already exists.");
    }
    throw error;
  }

  await writeAudit({
    userId: auth.user.id,
    action: "department.admin.create",
    entity: "User",
    entityId: String(user._id),
    metadata: { email, departmentId: params.id },
  });

  return NextResponse.json(
    {
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        departmentId: params.id,
        departmentName: department.name,
        downloadTokenLimit: user.downloadTokenLimit,
      },
    },
    { status: 201 }
  );
}
