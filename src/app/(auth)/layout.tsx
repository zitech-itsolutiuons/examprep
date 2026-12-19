import { Brand } from "@/components/layout/brand";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex h-16 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
        <Brand href="/" />
        <ThemeToggle />
      </header>

      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">{children}</div>
      </div>

      <footer className="border-t border-border py-5 text-center text-xs text-muted-foreground">
        Powered by <span className="font-semibold text-primary">ZITECHURITY IT SOLUTIONS</span>
      </footer>
    </div>
  );
}
