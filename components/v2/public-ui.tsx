import Link from "next/link";
import { Crest } from "@/components/v2/crest";
import { matchPath } from "@/lib/v2/public";
import { cn } from "@/lib/utils";

const TABS = [
  { slug: "calendario", label: "Calendario" },
  { slug: "tabla", label: "Tabla" },
  { slug: "liguilla", label: "Liguilla" },
  { slug: "estadisticas", label: "Estadísticas" },
] as const;

/** Cabecera de las páginas públicas de una competición, con sus pestañas. */
export function CompetitionHeader({ comp, season, active, title, description }: { comp: { slug: string; name: string }; season: string; active?: (typeof TABS)[number]["slug"]; title: string; description?: React.ReactNode }) {
  return (
    <header className="grid gap-4">
      <div className="grid gap-2">
        <div className="flex items-center gap-3">
          <span className="h-px w-10 bg-[var(--color-arena)]" />
          <p className="font-mono text-[0.65rem] font-semibold uppercase tracking-[0.32em] text-[var(--color-muted-foreground)]">
            {comp.name} · {season}
          </p>
        </div>
        <h1 className="font-display text-4xl leading-[0.95] tracking-tight sm:text-6xl">{title}</h1>
        {description && <p className="font-editorial text-sm italic text-[var(--color-muted-foreground)] sm:text-base">{description}</p>}
      </div>
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0" aria-label={comp.name}>
        {TABS.map((t) => (
          <Link
            key={t.slug}
            href={`/${comp.slug}/${t.slug}`}
            aria-current={active === t.slug ? "page" : undefined}
            className={cn(
              "whitespace-nowrap rounded-full border px-4 py-1.5 font-mono text-[0.62rem] uppercase tracking-[0.18em] transition",
              active === t.slug ? "border-[var(--color-arena)] bg-[var(--color-arena)] text-white shadow-[var(--shadow-arena)]" : "border-[var(--color-border)] hover:border-[var(--color-arena)]/50",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export type PublicMatch = {
  id: number;
  kickoffAt: Date;
  status: string;
  leg: number | null;
  homeScore: number | null;
  awayScore: number | null;
  home: string | null;
  away: string | null;
  homeColor: string | null;
  awayColor: string | null;
  homeCrest: string | null;
  awayCrest: string | null;
};

/** Fila de partido con escudos, enlazada a su página. */
export function MatchRow({ m, compSlug, fmt }: { m: PublicMatch; compSlug: string; fmt: Intl.DateTimeFormat }) {
  const played = m.status === "finished" || m.status === "live";
  return (
    <Link href={matchPath(compSlug, m)} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-3 py-3 text-sm transition hover:bg-[var(--color-surface-2)] sm:px-4">
      <span className="flex min-w-0 items-center justify-end gap-2 text-right">
        <span className="truncate font-medium">{m.home ?? "Por definir"}</span>
        <Crest name={m.home} crestPath={m.homeCrest} color={m.homeColor} size={28} />
      </span>
      <span className="grid min-w-20 justify-items-center">
        {played ? (
          <span className={cn("font-display text-2xl leading-none tabular", m.status === "live" && "text-[var(--color-arena)] glow-arena")}>
            {m.homeScore}-{m.awayScore}
          </span>
        ) : (
          <span className="font-mono text-[0.62rem] uppercase tracking-[0.1em] text-[var(--color-muted-foreground)]">{fmt.format(m.kickoffAt)}</span>
        )}
        {m.status === "live" && <span className="font-mono text-[0.55rem] uppercase tracking-[0.2em] text-[var(--color-arena)]">En vivo</span>}
        {m.leg && <span className="font-mono text-[0.55rem] uppercase tracking-[0.2em] text-[var(--color-muted-foreground)]">{m.leg === 1 ? "Ida" : "Vuelta"}</span>}
      </span>
      <span className="flex min-w-0 items-center gap-2">
        <Crest name={m.away} crestPath={m.awayCrest} color={m.awayColor} size={28} />
        <span className="truncate font-medium">{m.away ?? "Por definir"}</span>
      </span>
    </Link>
  );
}

export function CreateCta() {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-[var(--color-arena)]/40 bg-[color-mix(in_oklch,var(--color-arena)_6%,var(--color-surface))] p-5">
      <div aria-hidden className="spotlight pointer-events-none absolute inset-0" />
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-display text-2xl !leading-[1.1] tracking-tight">¿Quién sabe más de futbol en tu grupo?</p>
          <p className="font-editorial text-sm italic text-[var(--color-muted-foreground)]">Crea tu quiniela gratis y compite por puntos. Sin apuestas.</p>
        </div>
        <Link href="/quiniela-liga-mx" className="rounded-full bg-[var(--color-arena)] px-5 py-2.5 font-mono text-[0.65rem] uppercase tracking-[0.2em] text-white shadow-[var(--shadow-arena)]">
          Crear quiniela
        </Link>
      </div>
    </section>
  );
}
