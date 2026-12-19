import { NextResponse } from "next/server";

import { notFound } from "@/lib/api";
import { requireApiAdmin } from "@/lib/rbac";
import { revokeDepartmentCode } from "@/server/services/department-access";
import { writeAudit } from "@/server/services/audit";

type Params = { params: { id: string; codeId: string } };

export async function DELETE(_req: Request, { params }: Params) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const revoked = await revokeDepartmentCode(params.id, params.codeId);
  if (!revoked) return notFound("Active access code");

  await writeAudit({
    userId: auth.user.id,
    action: "department.code.revoke",
    entity: "DepartmentAccessCode",
    entityId: params.codeId,
    metadata: { departmentId: params.id },
  });

  return NextResponse.json({ revoked: true });
}
