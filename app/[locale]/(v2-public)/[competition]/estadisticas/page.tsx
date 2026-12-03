import { AdSlot } from "@/components/v2/ad-slot";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Crest } from "@/components/v2/crest";
import { CompetitionHeader, CreateCta } from "@/components/v2/public-ui";
import { currentSeason, getCompetition, matchPath, regularStandings, seasonSchedule } from "@/lib/v2/public";
import { seasonStats } from "@/lib/v2/season-stats";

export const revalidate = 600;

type Props = { params: Promise<{ competition: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const comp = await getCompetition((await params).competition);
  if (!comp) return {};
  const season = await currentSeason(comp.id);
  return {
    title: `Estadísticas ${comp.name} ${season?.name ?? ""} · Goles, local y visitante`,
    description: `Goles por partido, victorias de local y visitante, mejores ataques y defensas de la ${comp.name} ${season?.name ?? ""}. Datos para afinar tu quiniela.`,
    alternates: { canonical: `/${comp.slug}/estadisticas` },
  };
}

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="rise-in relative overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div aria-hidden className="halftone pointer-events-none absolute inset-0 opacity-[0.04]" />
      <p className="relative font-mono text-[0.58rem] uppercase tracking-[0.24em] text-[var(--color-muted-foreground)]">{label}</p>
      <p className="relative font-display text-4xl tabular">{value}</p>
      {sub && <p className="relative text-xs text-[var(--color-muted-foreground)]">{sub}</p>}
    </div>
  );
}

export default async function EstadisticasPage({ params }: Props) {
  const comp = await getCompetition((await params).competition);
  if (!comp?.enabled) notFound();
  const season = await currentSeason(comp.id);
  if (!season) notFound();
  const [schedule, table] = await Promise.all([seasonSchedule(season.id), regularStandings(season.id)]);
  const s = seasonStats(schedule);
  const attack = [...table].sort((a, b) => b.goalsFor - a.goalsFor).slice(0, 5);
  const defense = [...table].filter((t) => t.played > 0).sort((a, b) => a.goalsAgainst - b.goalsAgainst).slice(0, 5);
  const big = (m: { id: number } | null) => (m ? schedule.find((x) => x.id === m.id) : undefined);

  return (
    <div className="grid gap-8">
      <CompetitionHeader comp={comp} season={season.name} active="estadisticas" title="Estadísticas" description={`${s.played} de ${s.total} partidos jugados.`} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Goles" value={s.goals} sub={`${s.avgGoals} por partido`} />
        <Stat label="Gana el local" value={`${s.homeWinPct}%`} />
        <Stat label="Empates" value={`${s.drawPct}%`} sub={`${s.zeroZero} sin goles`} />
        <Stat label="Gana la visita" value={`${s.awayWinPct}%`} />
      </div>

      <div className="h-3 overflow-hidden rounded-full bg-[var(--color-surface-2)]" aria-hidden>
        <div className="flex h-full">
          <span className="bg-[var(--color-arena)]" style={{ width: `${s.homeWinPct}%` }} />
          <span className="bg-[var(--color-muted-foreground)]/50" style={{ width: `${s.drawPct}%` }} />
          <span className="bg-[var(--color-pitch)]" style={{ width: `${s.awayWinPct}%` }} />
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {(
          [
            ["Mejores ataques", attack, (t: (typeof table)[number]) => `${t.goalsFor} GF`],
            ["Mejores defensas", defense, (t: (typeof table)[number]) => `${t.goalsAgainst} GC`],
          ] as const
        ).map(([title, list, val]) => (
          <section key={title} className="grid gap-2">
            <h2 className="font-mono text-[0.62rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)]">{title}</h2>
            <ol className="divide-y divide-[var(--color-border)] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
              {list.map((t, i) => (
                <li key={t.teamId} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className={`w-5 font-display text-lg ${i === 0 ? "text-[var(--color-arena)]" : ""}`}>{i + 1}</span>
                  <Crest name={t.name} crestPath={t.crest} color={t.color} size={24} />
                  <span className="min-w-0 flex-1 truncate">{t.name}</span>
                  <b className="font-mono text-xs">{val(t)}</b>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {(
          [
            ["Partido con más goles", big(s.mostGoals)],
            ["Mayor goleada", big(s.biggestWin)],
          ] as const
        ).map(([label, m]) =>
          m ? (
            <Link key={label} href={matchPath(comp.slug, m)} className="grid gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 transition hover:border-[var(--color-arena)]/50">
              <p className="font-mono text-[0.58rem] uppercase tracking-[0.24em] text-[var(--color-muted-foreground)]">
                {label} · {m.roundName}
              </p>
              <div className="flex items-center gap-2 text-sm">
                <Crest name={m.home} crestPath={m.homeCrest} color={m.homeColor} size={26} />
                <span className="truncate">{m.home}</span>
                <b className="font-display text-2xl tabular text-[var(--color-arena)]">
                  {m.homeScore}-{m.awayScore}
                </b>
                <span className="truncate">{m.away}</span>
                <Crest name={m.away} crestPath={m.awayCrest} color={m.awayColor} size={26} />
              </div>
            </Link>
          ) : null,
        )}
      </div>
      <AdSlot placement="public-list" />
      <CreateCta />
    </div>
  );
}
