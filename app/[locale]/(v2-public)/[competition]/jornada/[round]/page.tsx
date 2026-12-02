import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentSeason, getCompetition, matchPath, seasonSchedule } from "@/lib/v2/public";

export const revalidate = 300;

type Props = { params: Promise<{ competition: string; round: string }> };

async function load(params: Props["params"]) {
  const { competition, round } = await params;
  const comp = await getCompetition(competition);
  if (!comp?.enabled) return null;
  const season = await currentSeason(comp.id);
  if (!season) return null;
  const all = await seasonSchedule(season.id);
  const ms = all.filter((m) => m.roundSlug === round);
  if (!ms.length) return null;
  const slugs = [...new Set(all.map((m) => m.roundSlug))];
  const i = slugs.indexOf(round);
  return { comp, season, ms, prev: slugs[i - 1], next: slugs[i + 1] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load(params);
  if (!d) return {};
  const title = `${d.ms[0].roundName} ${d.comp.name} ${d.season.name} · Partidos y resultados`;
  return {
    title,
    description: `Partidos, horarios y resultados de la ${d.ms[0].roundName} de la ${d.comp.name} ${d.season.name}. Pronostica con tus amigos en QuiniFut, gratis y sin apuestas.`,
    alternates: { canonical: `/${d.comp.slug}/jornada/${d.ms[0].roundSlug}` },
  };
}

export default async function JornadaPublicPage({ params }: Props) {
  const d = await load(params);
  if (!d) notFound();
  const { comp, season, ms, prev, next } = d;
  const fmt = new Intl.DateTimeFormat("es-MX", { timeZone: comp.defaultTz, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <h1 className="text-2xl font-black">
          {ms[0].roundName} · {comp.name} {season.name}
        </h1>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          Horarios del centro de México. <Link className="underline" href={`/${comp.slug}/calendario`}>Calendario completo</Link> ·{" "}
          <Link className="underline" href={`/${comp.slug}/tabla`}>Tabla general</Link>
        </p>
      </div>
      <ul className="divide-y divide-[var(--color-border)] rounded-lg border border-[var(--color-border)]">
        {ms.map((m) => (
          <li key={m.id}>
            <Link href={matchPath(comp.slug, m)} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2.5 text-sm hover:bg-[var(--color-surface-2)]">
              <span className="truncate text-right">{m.home ?? "Por definir"}</span>
              <span className="min-w-20 text-center font-mono font-bold tabular-nums">
                {m.status === "finished" || m.status === "live" ? `${m.homeScore} - ${m.awayScore}` : fmt.format(m.kickoffAt)}
                {m.status === "live" && <span className="block text-[10px] text-[var(--color-arena)]">EN VIVO</span>}
              </span>
              <span className="truncate">{m.away ?? "Por definir"}</span>
            </Link>
          </li>
        ))}
      </ul>
      <nav className="flex justify-between text-sm">
        {prev ? <Link className="underline" href={`/${comp.slug}/jornada/${prev}`}>← Anterior</Link> : <span />}
        {next ? <Link className="underline" href={`/${comp.slug}/jornada/${next}`}>Siguiente →</Link> : <span />}
      </nav>
      <p className="rounded-lg bg-[var(--color-surface-2)] p-3 text-sm">
        ¿Quién gana esta jornada en tu grupo? <Link className="font-semibold underline" href="/quiniela-liga-mx">Crea tu quiniela gratis</Link>.
      </p>
    </div>
  );
}
