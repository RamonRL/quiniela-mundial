import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/v2/ad-slot";
import { Crest } from "@/components/v2/crest";
import { CompetitionHeader, CreateCta, MatchCard } from "@/components/v2/public-ui";
import { Section } from "@/components/v2/section";
import { currentSeason, getCompetition, previousSeason, regularStandings, seasonSchedule } from "@/lib/v2/public";
import { goalsByRound, seasonStats } from "@/lib/v2/season-stats";

export const revalidate = 600;
// Prerenderizada y revalidada (ISR). Sin generateStaticParams, Next la genera en cada visita.
export const generateStaticParams = () => [{ competition: "liga-mx" }];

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

export default async function EstadisticasPage({ params }: Props) {
  const comp = await getCompetition((await params).competition);
  if (!comp?.enabled) notFound();
  const season = await currentSeason(comp.id);
  if (!season) notFound();
  let shown = season;
  let schedule = await seasonSchedule(season.id);
  // Torneo sin empezar: los números del anterior sirven más que una página de ceros.
  const previous = schedule.some((m) => m.status === "finished") ? null : await previousSeason(comp.id);
  if (previous) {
    shown = previous;
    schedule = await seasonSchedule(previous.id);
  }
  const table = (await regularStandings(shown.id)).filter((t) => t.played > 0);
  const s = seasonStats(schedule);
  const byRound = goalsByRound(schedule).filter((r) => r.slug.startsWith("jornada-"));
  const top = Math.max(1, ...byRound.map((r) => r.goals / r.played));
  const attack = [...table].sort((a, b) => b.goalsFor - a.goalsFor).slice(0, 6);
  const defense = [...table].sort((a, b) => a.goalsAgainst - b.goalsAgainst).slice(0, 6);
  const full = (m: { id: number } | null) => (m ? schedule.find((x) => x.id === m.id) : undefined);
  const outcomes = [
    { label: "Gana el local", pct: s.homeWinPct, cls: "bg-[var(--color-brand)] text-white" },
    { label: "Empate", pct: s.drawPct, cls: "bg-[var(--color-surface-3)]" },
    { label: "Gana la visita", pct: s.awayWinPct, cls: "bg-[var(--color-foreground)] text-[var(--color-bg)]" },
  ];

  return (
    <div className="grid grid-cols-1 gap-12">
      <CompetitionHeader
        comp={comp}
        season={season.name}
        active="estadisticas"
        title="Estadísticas"
        description={previous ? `Aún no se juega: estos son los números del ${previous.name}, para ir afinando.` : `${s.played} de ${s.total} partidos jugados.`}
      />
      {s.played > 0 && (
        <>
          <section className="grid gap-4">
            <h2 className="sr-only">Cómo terminan los partidos</h2>
            <div className="bar-grow flex h-40 gap-1 overflow-hidden rounded-3xl sm:h-52">
              {outcomes.map((o) => (
                <div key={o.label} className={`flex min-w-0 flex-col justify-end p-3 sm:p-6 ${o.cls}`} style={{ width: `${o.pct}%` }}>
                  <span className="font-display text-4xl tabular sm:text-7xl">{o.pct}%</span>
                  <span className="text-xs font-semibold sm:text-base">{o.label}</span>
                </div>
              ))}
            </div>
          </section>

          <Section title={`${s.goals} goles`}>
            <p className="max-w-xl text-pretty text-[var(--color-muted-foreground)]">
              {s.avgGoals.toLocaleString("es-MX")} por partido. {s.zeroZero === 0 ? "Ninguno acabó" : s.zeroZero === 1 ? "Solo uno acabó" : `${s.zeroZero} acabaron`} sin goles. Promedio de cada jornada:
            </p>
            <ol className="mt-2 flex h-44 items-end gap-1 sm:gap-2">
              {byRound.map((r, i) => {
                const avg = r.goals / r.played;
                return (
                  <li key={r.slug} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1 text-center">
                    <span className="hidden text-xs tabular text-[var(--color-muted-foreground)] sm:block">{avg.toLocaleString("es-MX", { maximumFractionDigits: 1 })}</span>
                    <span
                      role="img"
                      aria-label={`${r.name}: ${r.goals} goles en ${r.played} partidos`}
                      className="podium-step rounded-t-md bg-[var(--color-brand)]"
                      style={{ height: `${(avg / top) * 78}%`, "--i": i / 2 } as React.CSSProperties}
                    />
                    <span className="text-xs tabular text-[var(--color-muted-foreground)]">{r.name.replace("Jornada ", "")}</span>
                  </li>
                );
              })}
            </ol>
          </Section>

          <div className="grid gap-12 md:grid-cols-2 md:gap-8">
            {(
              [
                ["Las que más meten", attack, (t: (typeof table)[number]) => t.goalsFor],
                ["Las que menos reciben", defense, (t: (typeof table)[number]) => t.goalsAgainst],
              ] as const
            ).map(([title, list, val]) => {
              const max = Math.max(1, ...list.map(val));
              return (
                <Section key={title} title={title}>
                  <ol className="grid gap-2">
                    {list.map((t, i) => (
                      <li key={t.teamId} className="club flex items-center gap-3" style={{ "--c": t.color } as React.CSSProperties}>
                        <Crest name={t.name} crestPath={t.crest} color={t.color} size={36} />
                        <div className="grid min-w-0 flex-1 gap-1">
                          <span className="flex justify-between gap-3 text-sm">
                            <span className="truncate font-semibold">{t.name}</span>
                            <span className="tabular text-[var(--color-muted-foreground)]">{(val(t) / t.played).toLocaleString("es-MX", { maximumFractionDigits: 1 })} por partido</span>
                          </span>
                          <span className="stagger block h-2 rounded-full bg-[var(--club)]" style={{ width: `${(val(t) / max) * 100}%`, "--i": i } as React.CSSProperties} />
                        </div>
                        <span className="w-9 text-right font-display text-3xl tabular">{val(t)}</span>
                      </li>
                    ))}
                  </ol>
                </Section>
              );
            })}
          </div>

          <div className="grid gap-8 md:grid-cols-2">
            {(
              [
                ["El de más goles", full(s.mostGoals)],
                ["La goleada", full(s.biggestWin)],
              ] as const
            ).map(([title, m]) => m && (
              <Section key={title} title={title}>
                <MatchCard m={m} compSlug={comp.slug} tz={comp.defaultTz} />
              </Section>
            ))}
          </div>
        </>
      )}
      <AdSlot placement="public-list" />
      <CreateCta />
    </div>
  );
}
