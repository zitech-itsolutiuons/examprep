import { requireAdminArea } from "@/lib/rbac";
import { listDepartmentAccess } from "@/server/services/department-access";
import { PageHeader } from "@/components/layout/page-header";
import {
  DepartmentAccessManager,
  type DepartmentAccessRow,
} from "@/components/admin/department-access-manager";

export const metadata = { title: "Departments & access" };

export default async function AdminDepartmentAccessPage() {
  const user = await requireAdminArea();
  const isGlobalAdmin = user.role === "ADMIN";

  const rows = await listDepartmentAccess(isGlobalAdmin ? undefined : user.departmentId);
  const departments: DepartmentAccessRow[] = rows.map((department) => ({
    id: department.id,
    name: department.name,
    slug: department.slug,
    description: department.description,
    isActive: department.isActive,
    subjectCount: department.subjectCount,
    admins: department.admins,
    codes: department.codes.map((code) => ({
      id: code.id,
      codeSuffix: code.codeSuffix,
      redeemedAt: code.redeemedAt?.toISOString() ?? null,
      revokedAt: code.revokedAt?.toISOString() ?? null,
    })),
    downloadTokens: department.downloadTokens.map((token) => ({
      id: token.id,
      token: token.token,
      tokenSuffix: token.tokenSuffix,
      expiresAt: token.expiresAt.toISOString(),
      lastUsedAt: token.lastUsedAt?.toISOString() ?? null,
      revokedAt: token.revokedAt?.toISOString() ?? null,
    })),
  }));
  const ownAdmin = !isGlobalAdmin
    ? departments[0]?.admins.find((admin) => admin.id === user.id)
    : undefined;

  return (
    <div>
      <PageHeader
        title={isGlobalAdmin ? "Departments & access" : "App download tokens"}
        description={
          isGlobalAdmin
            ? "Organize subjects, issue student codes and offline-download tokens, and assign department admins."
            : "Create reusable tokens for this department's published question packs."
        }
      />
      <DepartmentAccessManager
        departments={departments}
        canManageDepartments={isGlobalAdmin}
        downloadTokenLimit={
          isGlobalAdmin ? null : ownAdmin?.downloadTokenLimit ?? 0
        }
        downloadTokenCount={ownAdmin?.activeDownloadTokenCount ?? 0}
      />
    </div>
  );
}
