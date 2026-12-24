import { AdSlot } from "@/components/v2/ad-slot";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompetitionHeader, CreateCta, MatchDays } from "@/components/v2/public-ui";
import { RoundStrip } from "@/components/v2/round-strip";
import { currentSeason, getCompetition, seasonSchedule } from "@/lib/v2/public";

export const revalidate = 300;
// Sin esto Next genera la página en cada visita: la lista vacía activa la caché (ISR) bajo demanda.
export const generateStaticParams = () => [];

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
  const rounds = [...Map.groupBy(all, (m) => m.roundSlug).values()].map((r) => ({ slug: r[0].roundSlug, name: r[0].roundName, done: r.every((m) => m.status === "finished") }));
  return { comp, season, ms, rounds };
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
  const { comp, season, ms, rounds } = d;

  return (
    <div className="grid grid-cols-1 gap-8">
      <div className="grid min-w-0 gap-6">
        <CompetitionHeader comp={comp} season={season.name} title={ms[0].roundName} description="Horarios del centro de México. Toca un partido para ver cómo llega cada equipo." />
        <RoundStrip rounds={rounds} active={ms[0].roundSlug} base={`/${comp.slug}/jornada`} />
      </div>
      <MatchDays ms={ms} compSlug={comp.slug} tz={comp.defaultTz} as="h2" />
      <AdSlot placement="public-list" />
      <CreateCta />
    </div>
  );
}
