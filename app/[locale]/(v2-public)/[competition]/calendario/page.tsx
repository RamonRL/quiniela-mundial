import { Fragment } from "react";
import { AdSlot } from "@/components/v2/ad-slot";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CompetitionHeader,
  CreateCta,
  MatchRow,
} from "@/components/v2/public-ui";
import { currentSeason, getCompetition, seasonSchedule } from "@/lib/v2/public";

export const revalidate = 300;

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
  const schedule = await seasonSchedule(season.id);

  const fmt = new Intl.DateTimeFormat("es-MX", {
    timeZone: comp.defaultTz,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  const byRound = Map.groupBy(schedule, (m) => m.roundSlug);

  const next = schedule.find((m) => m.status !== "finished")?.roundSlug;

  return (
    <div className="grid gap-8">
      <CompetitionHeader
        comp={comp}
        season={season.name}
        active="calendario"
        title="Calendario"
        description="Fechas, horarios del centro de México y resultados de todas las jornadas."
      />
      {[...byRound.values()].map((ms, i) => (
        <Fragment key={ms[0].roundSlug}>
          {i > 0 && i % 3 === 0 && <AdSlot placement="public-list" />}
          <section id={ms[0].roundSlug} className="grid scroll-mt-20 gap-2">
            <div className="flex items-center gap-3">
              <span
                className={`h-px w-6 ${ms[0].roundSlug === next ? "bg-[var(--color-arena)]" : "bg-[var(--color-border-strong)]"}`}
              />
              <h2 className="font-display text-2xl tracking-tight">
                <Link
                  className="hover:text-[var(--color-arena)]"
                  href={`/${comp.slug}/jornada/${ms[0].roundSlug}`}
                >
                  {ms[0].roundName}
                </Link>
              </h2>
              {ms[0].roundSlug === next && (
                <span className="rounded-full bg-[var(--color-arena)] px-2 py-0.5 font-mono text-[0.55rem] uppercase tracking-[0.2em] text-white">
                  Ahora
                </span>
              )}
              <span className="h-px flex-1 bg-[var(--color-border)]" />
            </div>
            <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
              {ms.map((m) => (
                <MatchRow key={m.id} m={m} compSlug={comp.slug} fmt={fmt} />
              ))}
            </div>
          </section>
        </Fragment>
      ))}
      <CreateCta />
    </div>
  );
}
