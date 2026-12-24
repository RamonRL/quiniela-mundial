import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/v2/ad-slot";
import { Crest } from "@/components/v2/crest";
import { CompetitionHeader, CreateCta } from "@/components/v2/public-ui";
import { currentSeason, getCompetition, matchPath, previousSeason, seasonSchedule } from "@/lib/v2/public";
import { knockoutTies } from "@/lib/v2/season-stats";
import { cn } from "@/lib/utils";

export const revalidate = 300;
// Prerenderizada y revalidada (ISR). Sin generateStaticParams, Next la genera en cada visita.
export const generateStaticParams = () => [{ competition: "liga-mx" }];

type Props = { params: Promise<{ competition: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const comp = await getCompetition((await params).competition);
  if (!comp) return {};
  const season = await currentSeason(comp.id);
  return {
    title: `Liguilla ${comp.name} ${season?.name ?? ""} · Cuadro y resultados`,
    description: `Cuadro de la Liguilla de la ${comp.name} ${season?.name ?? ""}: cruces, resultados de ida y vuelta y global. Pronostica con tus amigos en QuiniFut, gratis y sin apuestas.`,
    alternates: { canonical: `/${comp.slug}/liguilla` },
  };
}

export default async function LiguillaPage({ params }: Props) {
  const comp = await getCompetition((await params).competition);
  if (!comp?.enabled) notFound();
  const season = await currentSeason(comp.id);
  if (!season) notFound();
  let shown = season;
  let schedule = await seasonSchedule(season.id);
  let rounds = knockoutTies(schedule);
  // Hasta que haya cruces, el cuadro del torneo anterior.
  const previous = rounds.length ? null : await previousSeason(comp.id);
  if (previous) {
    shown = previous;
    schedule = await seasonSchedule(previous.id);
    rounds = knockoutTies(schedule);
  }
  const team = new Map(schedule.flatMap((m) => [[m.home, { crest: m.homeCrest, color: m.homeColor }], [m.away, { crest: m.awayCrest, color: m.awayColor }]] as const));
  const fmt = new Intl.DateTimeFormat("es-MX", { timeZone: comp.defaultTz, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const final = rounds.find((r) => r.slug === "final")?.ties[0];
  const champion = final?.winner;

  return (
    <div className="grid grid-cols-1 gap-8">
      <CompetitionHeader
        comp={comp}
        season={season.name}
        active="liguilla"
        title="Liguilla"
        description={previous && rounds.length ? `Los cruces salen al terminar la fase regular. Mientras, así acabó el ${previous.name}.` : "Ida y vuelta: avanza quien suma más goles en el global."}
      />
      {champion && (
        <div className="club pop flex items-center gap-5 overflow-hidden rounded-3xl bg-[var(--club)] p-6 text-[var(--club-ink)] sm:gap-8 sm:p-10" style={{ "--c": team.get(champion)?.color } as React.CSSProperties}>
          <Crest name={champion} crestPath={team.get(champion)?.crest} color={team.get(champion)?.color} size={128} priority className="size-24! drop-shadow-xl sm:size-32!" />
          <div className="min-w-0">
            <p className="font-semibold">Campeón del {shown.name}</p>
            <p className="text-balance break-words font-display text-5xl sm:text-7xl">{champion}</p>
          </div>
        </div>
      )}
      {rounds.length > 0 && (
        <div className="no-scrollbar -mx-4 snap-x snap-mandatory scroll-px-4 overflow-x-auto overscroll-x-contain px-4 lg:mx-0 lg:snap-none lg:px-0">
          <div className="grid auto-cols-[min(80vw,19rem)] grid-flow-col gap-4 lg:auto-cols-fr">
            {rounds.map((r) => (
              <section key={r.slug} className="flex snap-start flex-col gap-3">
                <h2 className="font-display text-2xl">{r.name}</h2>
                <div className="flex flex-1 flex-col justify-around gap-3">
                  {r.ties.map((t) => {
                    const winner = t.winner;
                    const pens = t.legs.map((l) => schedule.find((m) => m.id === l.id)).find((m) => m?.homePens != null);
                    const side = (name: string | null, goals: number | undefined) => (
                      <div className={cn("flex items-center gap-3", winner && winner !== name && "text-[var(--color-muted-foreground)]")}>
                        <Crest name={name} crestPath={team.get(name)?.crest} color={team.get(name)?.color} size={32} />
                        <span className="min-w-0 flex-1 truncate font-semibold">{name ?? "Por definir"}</span>
                        <span className="font-display text-2xl tabular">{goals ?? "–"}</span>
                      </div>
                    );
                    return (
                      <article key={t.legs[0].id} className="plate grid gap-2.5 rounded-2xl p-4" style={{ "--h": team.get(t.a)?.color, "--a": team.get(t.b)?.color, "--plate": "24%" } as React.CSSProperties}>
                        {side(t.a, t.aggregate?.a)}
                        {side(t.b, t.aggregate?.b)}
                        <p className="flex flex-wrap gap-x-4 text-sm text-[var(--color-muted-foreground)]">
                          {t.legs.map((l, i) => (
                            <Link key={l.id} href={matchPath(comp.slug, l)} className="py-1 hover:text-[var(--color-foreground)] hover:underline">
                              {t.legs.length > 1 ? (i === 0 ? "Ida " : "Vuelta ") : ""}
                              {/* El global va en el orden local-visita de la ida. */}
                              {l.homeScore != null && l.awayScore != null ? (l.home === t.a ? `${l.homeScore}-${l.awayScore}` : `${l.awayScore}-${l.homeScore}`) : fmt.format(l.kickoffAt)}
                            </Link>
                          ))}
                          {pens && <span className="py-1">Penales {pens.home === t.a ? `${pens.homePens}-${pens.awayPens}` : `${pens.awayPens}-${pens.homePens}`}</span>}
                        </p>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
      <AdSlot placement="public-list" />
      <CreateCta />
    </div>
  );
}
