import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/v2/shell";
import { BRAND } from "@/lib/brand";
import { LEGAL_LINKS } from "@/lib/legal";

/** Layout de páginas públicas v2: sin cookies ni sesión, para servirlas desde caché. */
export default function PublicV2Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-bg)] text-[var(--color-foreground)]">
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[color-mix(in_oklch,var(--color-bg)_88%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-4 px-4">
          <Link href="/" className="shrink-0">
            <Wordmark priority className="h-8" />
          </Link>
          <nav className="hidden items-center gap-5 font-mono text-[0.62rem] uppercase tracking-[0.2em] text-[var(--color-muted-foreground)] sm:flex">
            <Link href="/liga-mx/calendario" className="hover:text-[var(--color-foreground)]">Calendario</Link>
            <Link href="/liga-mx/tabla" className="hover:text-[var(--color-foreground)]">Tabla</Link>
            <Link href="/liga-mx/liguilla" className="hover:text-[var(--color-foreground)]">Liguilla</Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/login" className="hidden font-mono text-[0.62rem] uppercase tracking-[0.2em] text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] sm:block">
              Entrar
            </Link>
            <Button asChild size="sm">
              <Link href="/quinielas">Crea tu quiniela gratis</Link>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t border-[var(--color-border)] px-4 py-5 text-center text-xs text-[var(--color-muted-foreground)]">
        <p>{BRAND.disclaimer}</p>
        <nav className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1">
          {LEGAL_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hover:underline">{l.label}</Link>
          ))}
          <Link href="/faq" className="hover:underline">Preguntas frecuentes</Link>
        </nav>
      </footer>
    </div>
  );
}
