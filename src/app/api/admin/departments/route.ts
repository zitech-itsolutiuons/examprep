import { NextResponse } from "next/server";

import { readJson, validationError } from "@/lib/api";
import { requireApiAdmin } from "@/lib/rbac";
import { createDepartment, listDepartmentAccess } from "@/server/services/department-access";
import { writeAudit } from "@/server/services/audit";
import { departmentCreateSchema } from "@/server/validators/department";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  return NextResponse.json({ departments: await listDepartmentAccess() });
}

export async function POST(req: Request) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const parsed = departmentCreateSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);

  const department = await createDepartment(parsed.data, auth.user.id);

  await writeAudit({
    userId: auth.user.id,
    action: "department.create",
    entity: "Department",
    entityId: department.id,
    metadata: { name: department.name, slug: department.slug },
  });

  return NextResponse.json({ department }, { status: 201 });
}
