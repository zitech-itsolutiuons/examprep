import { NextResponse } from "next/server";

import { badRequest, notFound } from "@/lib/api";
import { requireApiContentAdmin } from "@/lib/rbac";
import { writeAudit } from "@/server/services/audit";
import { revokeOfflineDownloadToken } from "@/server/services/offline-downloads";

type Params = { params: { id: string; tokenId: string } };

export async function DELETE(_request: Request, { params }: Params) {
  const auth = await requireApiContentAdmin();
  if (auth.error) return auth.error;
  if (auth.user.role !== "ADMIN" && auth.user.departmentId !== params.id) {
    return badRequest("You can only revoke tokens for your assigned department.");
  }

  const revoked = await revokeOfflineDownloadToken(params.id, params.tokenId);
  if (!revoked) return notFound("Active download token");

  await writeAudit({
    userId: auth.user.id,
    action: "offline_download_token.revoke",
    entity: "OfflineDownloadToken",
    entityId: params.tokenId,
    metadata: { departmentId: params.id },
  });

  return NextResponse.json({ revoked: true });
}
