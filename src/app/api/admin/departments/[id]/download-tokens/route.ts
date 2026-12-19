import { NextResponse } from "next/server";

import { badRequest, notFound } from "@/lib/api";
import { requireApiContentAdmin } from "@/lib/rbac";
import { writeAudit } from "@/server/services/audit";
import { issueOfflineDownloadToken } from "@/server/services/offline-downloads";

type Params = { params: { id: string } };

export async function POST(_request: Request, { params }: Params) {
  const auth = await requireApiContentAdmin();
  if (auth.error) return auth.error;
  if (auth.user.role !== "ADMIN" && auth.user.departmentId !== params.id) {
    return badRequest("You can only issue tokens for your assigned department.");
  }

  const result = await issueOfflineDownloadToken(params.id, auth.user.id);
  if (!result.ok) {
    if (result.reason === "department") return notFound("Active department");
    if (result.reason === "limit") {
      return badRequest("Your app download token limit has been reached.");
    }
    return badRequest("Your account cannot issue app download tokens.");
  }

  await writeAudit({
    userId: auth.user.id,
    action: "offline_download_token.issue",
    entity: "Department",
    entityId: params.id,
    metadata: { tokenId: result.id, expiresAt: result.expiresAt.toISOString() },
  });

  return NextResponse.json(
    { token: result.token, expiresAt: result.expiresAt.toISOString() },
    { status: 201 }
  );
}
