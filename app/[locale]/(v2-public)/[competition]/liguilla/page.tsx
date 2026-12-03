import { AdSlot } from "@/components/v2/ad-slot";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Trophy } from "lucide-react";
import { Crest } from "@/components/v2/crest";
import { CompetitionHeader, CreateCta } from "@/components/v2/public-ui";
import { currentSeason, getCompetition, matchPath, seasonSchedule } from "@/lib/v2/public";
import { knockoutTies } from "@/lib/v2/season-stats";
import { cn } from "@/lib/utils";

export const revalidate = 300;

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
  const schedule = await seasonSchedule(season.id);
  const rounds = knockoutTies(schedule);
  const team = new Map(schedule.flatMap((m) => [[m.home, { crest: m.homeCrest, color: m.homeColor }], [m.away, { crest: m.awayCrest, color: m.awayColor }]] as const));
  const fmt = new Intl.DateTimeFormat("es-MX", { timeZone: comp.defaultTz, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="grid gap-8">
      <CompetitionHeader comp={comp} season={season.name} active="liguilla" title="Liguilla" description="Ida y vuelta: avanza quien suma más goles en el global." />
      {rounds.length === 0 ? (
        <div className="grid justify-items-center gap-3 rounded-2xl border border-dashed border-[var(--color-border)] p-10 text-center">
          <Trophy className="size-8 text-[var(--color-muted-foreground)]" />
          <p className="font-editorial italic text-[var(--color-muted-foreground)]">La Liguilla arranca al terminar la fase regular.</p>
        </div>
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          <div className="grid auto-cols-[minmax(16rem,1fr)] grid-flow-col gap-4">
            {rounds.map((r) => (
              <section key={r.slug} className="grid content-start gap-3">
                <h2 className="font-mono text-[0.62rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)]">{r.name}</h2>
                {r.ties.map((t) => {
                  const winnerA = t.complete && t.aggregate && t.aggregate.a > t.aggregate.b;
                  const winnerB = t.complete && t.aggregate && t.aggregate.b > t.aggregate.a;
                  const Side = ({ name, goals, win }: { name: string | null; goals: number | undefined; win: boolean | null | undefined }) => (
                    <div className={cn("flex items-center gap-2.5 px-3 py-2.5", t.complete && !win && "opacity-50")}>
                      <Crest name={name} crestPath={team.get(name)?.crest} color={team.get(name)?.color} size={28} />
                      <span className={cn("min-w-0 flex-1 truncate text-sm", win && "font-semibold")}>{name ?? "Por definir"}</span>
                      <span className={cn("font-display text-2xl tabular", win && "text-[var(--color-arena)] glow-arena")}>{goals ?? "–"}</span>
                    </div>
                  );
                  return (
                    <article key={t.legs[0].id} className={cn("overflow-hidden rounded-xl border bg-[var(--color-surface)]", r.slug === "final" ? "border-[var(--color-arena)]/60 shadow-[var(--shadow-arena)]" : "border-[var(--color-border)]")}>
                      <Side name={t.a} goals={t.aggregate?.a} win={winnerA} />
                      <div className="border-t border-[var(--color-border)]" />
                      <Side name={t.b} goals={t.aggregate?.b} win={winnerB} />
                      <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-dashed border-[var(--color-border)] bg-[var(--color-surface-2)]/50 px-3 py-2 font-mono text-[0.58rem] uppercase tracking-[0.12em] text-[var(--color-muted-foreground)]">
                        {t.legs.map((l, i) => (
                          <Link key={l.id} href={matchPath(comp.slug, l)} className="hover:text-[var(--color-arena)]">
                            {t.legs.length > 1 ? (i === 0 ? "Ida " : "Vuelta ") : ""}
                            {l.status === "finished" || l.status === "live" ? `${l.homeScore}-${l.awayScore}` : fmt.format(l.kickoffAt)}
                          </Link>
                        ))}
                      </div>
                    </article>
                  );
                })}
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
