import { NextResponse } from "next/server";

import { notFound, readJson, validationError } from "@/lib/api";
import { requireApiAdmin } from "@/lib/rbac";
import { setDepartmentActive } from "@/server/services/department-access";
import { writeAudit } from "@/server/services/audit";
import { departmentUpdateSchema } from "@/server/validators/department";

type Params = { params: { id: string } };

export async function PATCH(req: Request, { params }: Params) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const parsed = departmentUpdateSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);

  const department = await setDepartmentActive(params.id, parsed.data.isActive);
  if (!department) return notFound("Department");

  await writeAudit({
    userId: auth.user.id,
    action: parsed.data.isActive ? "department.enable" : "department.disable",
    entity: "Department",
    entityId: department.id,
  });

  return NextResponse.json({ department });
}
