import { AdSlot } from "@/components/v2/ad-slot";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CompetitionHeader, CreateCta, MatchRow } from "@/components/v2/public-ui";
import { currentSeason, getCompetition, seasonSchedule } from "@/lib/v2/public";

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
    <div className="grid gap-6">
      <CompetitionHeader comp={comp} season={season.name} title={ms[0].roundName} description="Horarios del centro de México. Toca un partido para ver su ficha." />
      <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
        {ms.map((m) => (
          <MatchRow key={m.id} m={m} compSlug={comp.slug} fmt={fmt} />
        ))}
      </div>
      <nav className="flex justify-between gap-3 font-mono text-[0.65rem] uppercase tracking-[0.2em]">
        {prev ? (
          <Link className="rounded-full border border-[var(--color-border)] px-4 py-2 hover:border-[var(--color-arena)]/50" href={`/${comp.slug}/jornada/${prev}`}>
            ← Anterior
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link className="rounded-full border border-[var(--color-border)] px-4 py-2 hover:border-[var(--color-arena)]/50" href={`/${comp.slug}/jornada/${next}`}>
            Siguiente →
          </Link>
        ) : (
          <span />
        )}
      </nav>
      <AdSlot placement="public-list" />
      <CreateCta />
    </div>
  );
}
