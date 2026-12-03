import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { requireAdmin } from "@/lib/auth/guards";
import { GestionTabs } from "./tabs";

export const metadata = { title: { absolute: "Gestión · QuiniFut" }, robots: { index: false, follow: false } };

/** Admin de QuiniFut v2: independiente del /admin de la v1, pensado para el móvil. */
export default async function GestionLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  return (
    <div className="min-h-dvh bg-[var(--color-bg)] text-[var(--color-foreground)]">
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[color-mix(in_oklch,var(--color-bg)_90%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
          <Link href="/gestion" className="flex items-center gap-2 font-display text-xl tracking-tight">
            <ShieldCheck className="size-5 text-[var(--color-arena)]" /> Gestión
          </Link>
          <span className="truncate font-mono text-[0.6rem] uppercase tracking-[0.2em] text-[var(--color-muted-foreground)]">{me.nickname ?? me.email}</span>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Link href="/quinielas" className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]">
              App →
            </Link>
          </div>
        </div>
        <GestionTabs />
      </header>
      <main className="mx-auto grid max-w-5xl gap-6 px-4 py-6 pb-[calc(env(safe-area-inset-bottom)+2rem)]">{children}</main>
    </div>
  );
}
