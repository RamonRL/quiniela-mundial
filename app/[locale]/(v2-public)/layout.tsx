import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/v2/shell";
import { BRAND } from "@/lib/brand";
import { LEGAL_LINKS } from "@/lib/legal";

/** Layout de páginas públicas v2: sin cookies ni sesión, para servirlas desde caché. */
export default function PublicV2Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-bg)] text-[var(--color-foreground)]">
      <header className="border-b border-[var(--color-border)]">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <Link href="/"><Wordmark priority className="h-8" /></Link>
          <Button asChild size="sm"><Link href="/quinielas">Crea tu quiniela gratis</Link></Button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">{children}</main>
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
