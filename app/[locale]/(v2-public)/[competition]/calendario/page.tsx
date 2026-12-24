import { Fragment } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/v2/ad-slot";
import { CompetitionHeader, CreateCta, MatchDays } from "@/components/v2/public-ui";
import { RoundStrip } from "@/components/v2/round-strip";
import { Section } from "@/components/v2/section";
import { currentSeason, getCompetition, seasonSchedule } from "@/lib/v2/public";

export const revalidate = 300;
// Prerenderizada y revalidada (ISR). Sin generateStaticParams, Next la genera en cada visita.
export const generateStaticParams = () => [{ competition: "liga-mx" }];

type Props = { params: Promise<{ competition: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const comp = await getCompetition((await params).competition);
  if (!comp) return {};
  const season = await currentSeason(comp.id);
  const title = `Calendario ${comp.name} ${season?.name ?? ""} · Fechas, horarios y resultados`;
  return {
    title,
    description: `Calendario completo de la ${comp.name} ${season?.name ?? ""}: jornadas, horarios y resultados. Haz tu quiniela con amigos en QuiniFut, gratis y sin apuestas.`,
    alternates: { canonical: `/${comp.slug}/calendario` },
  };
}

export default async function CalendarioPage({ params }: Props) {
  const comp = await getCompetition((await params).competition);
  if (!comp?.enabled) notFound();
  const season = await currentSeason(comp.id);
  if (!season) notFound();
  const rounds = [...Map.groupBy(await seasonSchedule(season.id), (m) => m.roundSlug).values()];
  const done = (ms: (typeof rounds)[number]) => ms.every((m) => m.status === "finished" || m.status === "cancelled");
  // Se abre por donde va el torneo: lo que viene primero, lo ya jugado al final.
  const coming = rounds.filter((ms) => !done(ms));
  const past = rounds.filter(done).reverse();
  const now = (coming[0] ?? past[0])[0].roundSlug;

  const block = (ms: (typeof rounds)[number], i: number) => (
    <Fragment key={ms[0].roundSlug}>
      {i > 0 && i % 3 === 0 && <AdSlot placement="public-list" />}
      <Section
        id={ms[0].roundSlug}
        title={ms[0].roundName}
        href={`/${comp.slug}/jornada/${ms[0].roundSlug}`}
        more="Ver jornada"
        className={i > 1 ? "[contain-intrinsic-size:auto_700px] [content-visibility:auto]" : undefined}
      >
        <MatchDays ms={ms} compSlug={comp.slug} tz={comp.defaultTz} />
      </Section>
    </Fragment>
  );

  return (
    <div className="grid grid-cols-1 gap-10">
      <div className="grid min-w-0 gap-6">
        <CompetitionHeader comp={comp} season={season.name} active="calendario" title="Calendario" description="Horarios del centro de México. Toca un partido para ver cómo llega cada equipo." />
        <RoundStrip rounds={rounds.map((ms) => ({ slug: ms[0].roundSlug, name: ms[0].roundName, done: done(ms) }))} active={now} base={`/${comp.slug}/jornada`} />
      </div>
      {coming.map(block)}
      {past.length > 0 && coming.length > 0 && <h2 className="border-t border-[var(--color-border)] pt-10 font-display text-4xl">Ya jugadas</h2>}
      {past.map(block)}
      <CreateCta />
    </div>
  );
}
