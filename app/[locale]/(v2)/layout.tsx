import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";

/**
 * Shell mínimo de QuiniFut v2. El shell de la v1 ((app)/layout) depende de las
 * ligas del Mundial; este se sustituirá por el definitivo al portar el diseño.
 */
export default async function V2Layout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-bg)] text-[var(--color-foreground)]">
      <header className="sticky top-0 z-20 border-b border-[var(--color-border)] bg-[var(--color-bg)]/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link href="/quinielas" className="font-display text-xl font-black tracking-tight">
            Quini<span className="text-[var(--color-arena)]">Fut</span>
          </Link>
          <span className="truncate text-xs text-[var(--color-muted-foreground)]">{me.nickname ?? me.email}</span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">{children}</main>
      <footer className="border-t border-[var(--color-border)] px-4 py-5 text-center text-xs text-[var(--color-muted-foreground)]">
        QuiniFut no es una plataforma de apuestas. No gestiona dinero ni entrega premios. No está afiliada a ninguna liga,
        federación o club.
      </footer>
    </div>
  );
}
