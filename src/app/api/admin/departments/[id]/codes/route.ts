import { NextResponse } from "next/server";

import { notFound } from "@/lib/api";
import { requireApiAdmin } from "@/lib/rbac";
import { issueDepartmentCode } from "@/server/services/department-access";
import { writeAudit } from "@/server/services/audit";

type Params = { params: { id: string } };

export async function POST(_req: Request, { params }: Params) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const result = await issueDepartmentCode(params.id, auth.user.id);
  if (!result) return notFound("Active department");

  await writeAudit({
    userId: auth.user.id,
    action: "department.code.issue",
    entity: "Department",
    entityId: params.id,
    metadata: { accessCodeId: result.id },
  });

  return NextResponse.json({ code: result.code }, { status: 201 });
}
