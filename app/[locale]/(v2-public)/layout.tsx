import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SessionFlag } from "@/components/v2/session-flag";
import { BrandWordmark } from "@/components/brand/brand-wordmark";
import { BRAND } from "@/lib/brand";
import { LEGAL_LINKS } from "@/lib/legal";

const NAV = [
  { href: "/liga-mx/calendario", label: "Calendario" },
  { href: "/liga-mx/tabla", label: "Tabla" },
  { href: "/liga-mx/liguilla", label: "Liguilla" },
  { href: "/liga-mx/estadisticas", label: "Estadísticas" },
];
const link = "press flex h-11 items-center rounded-xl px-3 text-sm font-semibold text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]";

/** Layout de páginas públicas v2: sin leer sesión en servidor, para servirlas desde caché. */
export default function PublicV2Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-bg)] text-[var(--color-foreground)]">
      <SessionFlag />
      <header className="app-header sticky top-0 z-30 border-b border-transparent bg-[var(--color-bg)]/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
          <Link href="/" className="mr-2 shrink-0" aria-label={`${BRAND.name}, inicio`}>
            <BrandWordmark priority className="h-8 w-auto" />
          </Link>
          <nav aria-label="Liga MX" className="hidden items-center md:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={link}>{n.label}</Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1 in-data-[in]:hidden">
            <Link href="/login" className={link}>Entrar</Link>
            <Button asChild className="hidden sm:inline-flex">
              <Link href="/quinielas/nueva">Crear quiniela</Link>
            </Button>
          </div>
          <Button asChild variant="secondary" className="ml-auto hidden in-data-[in]:inline-flex">
            <Link href="/quinielas"><ArrowLeft /> Mis quinielas</Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-6 sm:pt-10">{children}</main>
      <footer className="border-t border-[var(--color-border)] px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-8 text-sm text-[var(--color-muted-foreground)]">
        <div className="mx-auto grid max-w-6xl gap-5">
          <nav aria-label="Pie de página" className="-ml-2 flex flex-wrap gap-x-2">
            {[...NAV.map((n) => ({ ...n })), { href: "/faq", label: "Preguntas frecuentes" }, ...LEGAL_LINKS].map((l) => (
              <Link key={l.href} href={l.href} className="flex min-h-11 items-center px-2 hover:text-[var(--color-foreground)] hover:underline">{l.label}</Link>
            ))}
          </nav>
          <p className="max-w-3xl text-pretty">{BRAND.disclaimer}</p>
        </div>
      </footer>
    </div>
  );
}
