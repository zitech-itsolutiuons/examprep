import { requireAdminArea } from "@/lib/rbac";
import { AppShell } from "@/components/layout/app-shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdminArea();

  return (
    <AppShell
      context={user.role === "DEPARTMENT_ADMIN" ? "department-admin" : "admin"}
      user={{ name: user.name ?? "Admin", email: user.email ?? "", role: user.role }}
    >
      {children}
    </AppShell>
  );
}
