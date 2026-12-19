import { Brand } from "@/components/layout/brand";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { GuestSessionNotice } from "@/components/layout/guest-session-notice";
import type { NavContext } from "@/components/layout/nav-items";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import type { Role } from "@/types/models";

type AppShellProps = {
  user: { name: string; email: string; role: Role };
  context: NavContext;
  /** GUEST sessions only: epoch ms the session lapses, for the countdown notice. */
  guestExpiresAt?: number;
  children: React.ReactNode;
};

const SHELL_LABEL: Record<
  NavContext,
  { text: string; variant: "warning" | "outline" | "default" }
> = {
  admin: { text: "Admin access", variant: "warning" },
  "department-admin": { text: "Department admin", variant: "warning" },
  student: { text: "Student", variant: "outline" },
  guest: { text: "Guest access", variant: "default" },
};

/**
 * Fixed sidebar + sticky topbar frame used by the student, admin, and guest areas.
 *
 * Server component: it only renders session data that the layout already loaded. The nav
 * itself is resolved from `context` inside the client nav components — passing the nav
 * groups down from here would mean sending Lucide icon *functions* across the
 * server→client boundary, which React rejects at render time.
 */
export function AppShell({ user, context, guestExpiresAt, children }: AppShellProps) {
  const isAdmin = context === "admin" || context === "department-admin";
  const brandHref = isAdmin
    ? context === "admin"
      ? "/admin/dashboard"
      : "/admin/subjects"
    : context === "guest"
      ? "/subjects"
      : "/dashboard";
  const brandSuffix = isAdmin ? "Admin" : context === "guest" ? "Guest" : undefined;
  const label = SHELL_LABEL[context];

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-border px-5">
          <Brand href={brandHref} suffix={brandSuffix} />
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <SidebarNav context={context} />
        </div>
        <div className="shrink-0 border-t border-border p-4">
          <Badge variant={label.variant}>{label.text}</Badge>
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-border bg-card px-4 sm:px-6">
          <MobileNav context={context} brandHref={brandHref} brandSuffix={brandSuffix} />
          <div className="lg:hidden">
            <Brand href={brandHref} suffix={brandSuffix} />
          </div>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <UserMenu
              name={user.name}
              email={user.email}
              role={user.role}
              context={context}
            />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
          {context === "guest" && guestExpiresAt !== undefined && (
            <GuestSessionNotice expiresAt={guestExpiresAt} />
          )}
          {children}
        </main>
        <footer className="mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6">
          <div className="border-t border-border pt-4 text-center text-xs text-muted-foreground">
            Powered by <span className="font-semibold text-primary">ZITECHURITY IT SOLUTIONS</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
