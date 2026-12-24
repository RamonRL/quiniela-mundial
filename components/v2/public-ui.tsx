import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Crest } from "@/components/v2/crest";
import { Mascot } from "@/components/v2/mascot";
import { matchPath } from "@/lib/v2/public";
import type { FormGame } from "@/lib/v2/season-stats";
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
    <header className="grid min-w-0 gap-6">
      <nav className="no-scrollbar -mx-4 overflow-x-auto border-b border-[var(--color-border)] px-4 sm:mx-0 sm:px-0" aria-label={comp.name}>
        <ul className="flex gap-6">
          {TABS.map((t) => (
            <li key={t.slug}>
              <Link
                href={`/${comp.slug}/${t.slug}`}
                aria-current={active === t.slug ? "page" : undefined}
                className={cn(
                  "-mb-px flex h-12 items-center whitespace-nowrap border-b-2 text-sm font-semibold transition-colors",
                  active === t.slug ? "border-[var(--color-arena)]" : "border-transparent text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]",
                )}
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="grid gap-2">
        <h1 className="font-display text-5xl sm:text-7xl">{title}</h1>
        <p className="max-w-2xl text-pretty text-[var(--color-muted-foreground)]">
          <span className="font-semibold text-[var(--color-foreground)]">{comp.name}, {season}.</span> {description}
        </p>
      </div>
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

const STATUS: Record<string, string> = { live: "En vivo", finished: "Final", postponed: "Aplazado", cancelled: "Cancelado" };

/** Partido con los colores de sus clubes, enlazado a su ficha. */
export function MatchCard({ m, compSlug, tz, date }: { m: PublicMatch; compSlug: string; tz: string; date?: boolean }) {
  const played = (m.status === "finished" || m.status === "live") && m.homeScore != null && m.awayScore != null;
  const time = new Intl.DateTimeFormat("es-MX", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(m.kickoffAt);
  const side = (name: string | null, crest: string | null, color: string | null, own: number | null, rival: number | null) => (
    <span className={cn("flex min-w-0 items-center gap-3", m.status === "finished" && own! < rival! && "text-[var(--color-muted-foreground)]")}>
      <Crest name={name} crestPath={crest} color={color} size={32} />
      <span className="min-w-0 flex-1 truncate font-semibold">{name ?? "Por definir"}</span>
      {played && <span className="font-display text-2xl tabular">{own}</span>}
    </span>
  );
  return (
    <Link
      href={matchPath(compSlug, m)}
      // El calendario pinta 153: precargarlos todos multiplicaría el tráfico.
      prefetch={false}
      className="plate press flex items-center gap-4 rounded-2xl px-4 py-3.5 hover:[--plate:38%]"
      style={{ "--h": m.homeColor, "--a": m.awayColor, "--plate": "20%" } as React.CSSProperties}
    >
      <span className="grid min-w-0 flex-1 gap-2">
        {side(m.home, m.homeCrest, m.homeColor, m.homeScore, m.awayScore)}
        {side(m.away, m.awayCrest, m.awayColor, m.awayScore, m.homeScore)}
      </span>
      <span className={cn("grid w-20 shrink-0 justify-items-end gap-0.5 text-right text-sm", m.status === "live" ? "font-semibold text-[var(--color-arena)]" : "text-[var(--color-muted-foreground)]")}>
        {STATUS[m.status] ?? <span className="font-semibold tabular text-[var(--color-foreground)]">{time}</span>}
        {date && !played && <span>{new Intl.DateTimeFormat("es-MX", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(m.kickoffAt)}</span>}
        {m.leg && <span>{m.leg === 1 ? "Ida" : "Vuelta"}</span>}
      </span>
    </Link>
  );
}

/** Partidos agrupados por día. */
export function MatchDays({ ms, compSlug, tz, as: H = "h3" }: { ms: PublicMatch[]; compSlug: string; tz: string; as?: "h2" | "h3" }) {
  const fmt = new Intl.DateTimeFormat("es-MX", { timeZone: tz, weekday: "long", day: "numeric", month: "long" });
  const byDay = Map.groupBy([...ms].sort((a, b) => a.kickoffAt.getTime() - b.kickoffAt.getTime()), (m) => fmt.format(m.kickoffAt));
  return (
    <div className="grid gap-5">
      {[...byDay].map(([day, list]) => (
        <div key={day} className="grid gap-2">
          <H className="text-sm font-semibold text-[var(--color-muted-foreground)] first-letter:uppercase">{day}</H>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((m) => (
              <MatchCard key={m.id} m={m} compSlug={compSlug} tz={tz} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const FORM = {
  G: { label: "Ganó", cls: "bg-[var(--color-success)] text-[var(--color-bg)]" },
  E: { label: "Empató", cls: "bg-[var(--color-foreground)]/15" },
  P: { label: "Perdió", cls: "bg-[var(--color-danger)] text-[var(--color-bg)]" },
} as const;

/** Racha: G, E o P de los últimos partidos, el más reciente a la derecha. */
export function FormStrip({ games, className }: { games: FormGame[]; className?: string }) {
  return (
    <span className={cn("inline-flex gap-1", className)}>
      {games.map((g) => (
        <span
          key={g.id}
          title={`${FORM[g.result].label} ${g.own}-${g.rival} contra ${g.opponent}`}
          className={cn("grid size-6 place-items-center rounded-md text-xs font-bold", FORM[g.result].cls)}
        >
          {g.result}
        </span>
      ))}
    </span>
  );
}

/** Invitación a crear quiniela; a quien ya tiene sesión no se le enseña. */
export function CreateCta() {
  return (
    <section className="relative mt-6 flex items-end overflow-hidden rounded-3xl bg-[var(--color-brand)] text-white in-data-[in]:hidden">
      <div className="grid flex-1 justify-items-start gap-4 p-6 sm:p-10">
        <h2 className="max-w-md text-balance font-display text-4xl sm:text-5xl">Demuestren quién sabe más de futbol</h2>
        <p className="max-w-sm">Pronostica cada jornada con tus amigos. Gratis hasta 10 personas y sin apuestas.</p>
        <Button asChild size="lg" className="bg-white text-black hover:bg-white/90">
          <Link href="/quinielas/nueva">Crear mi quiniela <ArrowRight /></Link>
        </Button>
      </div>
      <Mascot className="-mb-6 mr-2 hidden h-64 shrink-0 self-end min-[420px]:block sm:mr-10 sm:h-72" />
    </section>
  );
}
