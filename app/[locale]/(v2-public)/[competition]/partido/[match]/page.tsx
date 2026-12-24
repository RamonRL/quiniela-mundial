import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowRight, ChevronLeft } from "lucide-react";
import { AdSlot } from "@/components/v2/ad-slot";
import { Crest } from "@/components/v2/crest";
import { MatchScoreboard } from "@/components/v2/match-scoreboard";
import { CreateCta, FormStrip, MatchCard } from "@/components/v2/public-ui";
import { Section } from "@/components/v2/section";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";
import { getCompetition, matchPath, previousSeason, publicMatch, regularStandings, seasonSchedule } from "@/lib/v2/public";
import { teamForm } from "@/lib/v2/season-stats";

export const revalidate = 300;
// Sin esto Next genera la página en cada visita: la lista vacía activa la caché (ISR) bajo demanda.
export const generateStaticParams = () => [];

type Props = { params: Promise<{ competition: string; match: string }> };

async function load(params: Props["params"]) {
  const { competition, match } = await params;
  const id = Number(/^(\d+)/.exec(match)?.[1]);
  if (!id) return null;
  const comp = await getCompetition(competition);
  if (!comp?.enabled) return null;
  const m = await publicMatch(comp.id, id);
  return m ? { comp, m, path: matchPath(comp.slug, m), slug: match } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load(params);
  if (!d) return {};
  const vs = `${d.m.home ?? "Por definir"} vs ${d.m.away ?? "Por definir"}`;
  return {
    title: `${vs} · ${d.m.roundName} ${d.comp.name} ${d.m.seasonName}`,
    description: `${vs}, ${d.m.roundName} de la ${d.comp.name} ${d.m.seasonName}: horario y resultado. Pronostica el marcador con tus amigos en QuiniFut, gratis y sin apuestas.`,
    alternates: { canonical: d.path },
  };
}

const EVENT_STATUS: Record<string, string> = {
  postponed: "https://schema.org/EventPostponed",
  cancelled: "https://schema.org/EventCancelled",
};

export default async function PartidoPage({ params }: Props) {
  const d = await load(params);
  if (!d) notFound();
  const { comp, m, path } = d;
  if (`/${comp.slug}/partido/${d.slug}` !== path) permanentRedirect(path);

  const ld = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: `${m.home ?? "Por definir"} vs ${m.away ?? "Por definir"}`,
    startDate: m.kickoffAt.toISOString(),
    sport: "Soccer",
    eventStatus: EVENT_STATUS[m.status] ?? "https://schema.org/EventScheduled",
    url: `${BRAND.url}${path}`,
    superEvent: { "@type": "SportsEvent", name: `${comp.name} ${m.seasonName}` },
    ...(m.home && { homeTeam: { "@type": "SportsTeam", name: m.home } }),
    ...(m.away && { awayTeam: { "@type": "SportsTeam", name: m.away } }),
  };

  // Contexto para pronosticar: cómo llega cada uno, contando el torneo anterior.
  const previous = await previousSeason(comp.id);
  const [schedule, before, table] = await Promise.all([
    seasonSchedule(m.seasonId),
    previous && previous.id !== m.seasonId ? seasonSchedule(previous.id) : [],
    regularStandings(m.seasonId),
  ]);
  const history = [...before, ...schedule].filter((x) => x.id !== m.id && x.kickoffAt < m.kickoffAt);
  const form = teamForm(history);
  const duels = history.filter((x) => x.status === "finished" && [x.home, x.away].includes(m.home) && [x.home, x.away].includes(m.away)).reverse();
  const round = schedule.filter((x) => x.roundSlug === m.roundSlug && x.id !== m.id);
  const sides = [
    { name: m.home, crest: m.homeCrest, color: m.homeColor },
    { name: m.away, crest: m.awayCrest, color: m.awayColor },
  ];
  const known = sides.filter((t) => t.name && form.get(t.name)?.length);

  return (
    <div className="grid grid-cols-1 gap-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="grid gap-3">
        <Link href={`/${comp.slug}/jornada/${m.roundSlug}`} className="press -ml-2 flex h-11 items-center gap-1 justify-self-start px-2 text-sm font-semibold text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]">
          <ChevronLeft className="size-4" /> {m.roundName}, {m.seasonName}
        </Link>
        <h1 className="sr-only">
          {m.home ?? "Por definir"} vs {m.away ?? "Por definir"}
        </h1>
        <MatchScoreboard
          match={{
            id: m.id,
            kickoffAt: m.kickoffAt.toISOString(),
            status: m.status,
            minute: m.minute,
            score: m.homeScore != null && m.awayScore != null ? { home: m.homeScore, away: m.awayScore } : null,
            pens: m.homePens != null && m.awayPens != null ? { home: m.homePens, away: m.awayPens } : null,
          }}
          home={sides[0]}
          away={sides[1]}
          tz={comp.defaultTz}
          label={`${m.roundName}${m.leg ? `, ${m.leg === 1 ? "ida" : "vuelta"}` : ""}`}
          liveUrl={process.env.NEXT_PUBLIC_DATA_BASE_URL ? `${process.env.NEXT_PUBLIC_DATA_BASE_URL}/v1/${comp.slug}/${m.seasonSlug}/live.json` : null}
        />
        {m.status === "scheduled" && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-2">
            <p className="text-[var(--color-muted-foreground)]">¿Cómo queda? Ponlo en tu quiniela antes de que empiece.</p>
            <Button asChild size="lg">
              <Link href="/quinielas">Pronosticar <ArrowRight /></Link>
            </Button>
          </div>
        )}
      </div>
      <AdSlot placement="match-top" />

      {known.length > 0 && (
        <Section title="Cómo llegan">
          <div className="grid gap-8 md:grid-cols-2">
            {known.map((t) => {
              const games = form.get(t.name!)!;
              const row = table.find((r) => r.name === t.name && r.played > 0);
              return (
                <div key={t.name} className="grid content-start gap-3">
                  <div className="flex items-center gap-3">
                    <Crest name={t.name} crestPath={t.crest} color={t.color} size={44} />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-display text-2xl">{t.name}</h3>
                      {row && <p className="text-sm text-[var(--color-muted-foreground)]">{row.position}º con {row.points} puntos</p>}
                    </div>
                    <FormStrip games={games} />
                  </div>
                  <ol className="divide-y divide-[var(--color-border)]">
                    {[...games].reverse().map((g) => (
                      <li key={g.id} className="flex items-center gap-3 py-2.5 text-sm">
                        <span className="w-12 text-[var(--color-muted-foreground)]">{g.home ? "Local" : "Visita"}</span>
                        <span className="min-w-0 flex-1 truncate">contra {g.opponent}</span>
                        <span className="font-display text-xl tabular">{g.own}-{g.rival}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
          </div>
        </Section>
      )}

      {duels.length > 0 && (
        <Section title="Las últimas veces">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {duels.slice(0, 3).map((x) => (
              <MatchCard key={x.id} m={x} compSlug={comp.slug} tz={comp.defaultTz} />
            ))}
          </div>
        </Section>
      )}

      {round.length > 0 && (
        <Section title={`También en la ${m.roundName.toLowerCase()}`} href={`/${comp.slug}/jornada/${m.roundSlug}`} more="Ver jornada">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {round.map((x) => (
              <MatchCard key={x.id} m={x} compSlug={comp.slug} tz={comp.defaultTz} />
            ))}
          </div>
        </Section>
      )}
      <AdSlot placement="match-bottom" />
      <CreateCta />
    </div>
  );
}
