import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/v2/ad-slot";
import { Crest } from "@/components/v2/crest";
import { CompetitionHeader, CreateCta, FormStrip } from "@/components/v2/public-ui";
import { currentSeason, getCompetition, matchPath, regularStandings, seasonSchedule } from "@/lib/v2/public";
import { nextGames, teamForm } from "@/lib/v2/season-stats";
import { cn } from "@/lib/utils";

/** Zonas de clasificación por competición (formato vigente). */
const ZONES: Record<string, { from: number; to: number; label: string }[]> = {
  "liga-mx": [
    { from: 1, to: 6, label: "A la Liguilla" },
    { from: 7, to: 10, label: "Al Play-In" },
  ],
};

export const revalidate = 300;
// Prerenderizada y revalidada (ISR). Sin generateStaticParams, Next la genera en cada visita.
export const generateStaticParams = () => [{ competition: "liga-mx" }];

type Props = { params: Promise<{ competition: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const comp = await getCompetition((await params).competition);
  if (!comp) return {};
  const season = await currentSeason(comp.id);
  return {
    title: `Tabla general ${comp.name} ${season?.name ?? ""}`,
    description: `Tabla general de la ${comp.name} ${season?.name ?? ""} actualizada: puntos, partidos y goles. Compite con tus amigos en QuiniFut, gratis y sin apuestas.`,
    alternates: { canonical: `/${comp.slug}/tabla` },
  };
}

export default async function TablaPage({ params }: Props) {
  const comp = await getCompetition((await params).competition);
  if (!comp?.enabled) notFound();
  const season = await currentSeason(comp.id);
  if (!season) notFound();
  const [rows, schedule] = await Promise.all([regularStandings(season.id), seasonSchedule(season.id)]);
  const started = rows.some((r) => r.played > 0);
  const table = started ? rows : [...rows].sort((a, b) => a.name.localeCompare(b.name, "es"));
  const form = teamForm(schedule);
  const next = nextGames(schedule);
  const crest = new Map(rows.map((r) => [r.name, r]));
  const zones = started ? (ZONES[comp.slug] ?? []) : [];
  const first = schedule.find((m) => m.status === "scheduled");
  const day = first && new Intl.DateTimeFormat("es-MX", { timeZone: comp.defaultTz, day: "numeric", month: "long" }).format(first.kickoffAt);
  const num = "px-1.5 py-2.5 text-center tabular sm:px-2.5";

  return (
    <div className="grid grid-cols-1 gap-8">
      <CompetitionHeader
        comp={comp}
        season={season.name}
        active="tabla"
        title="Tabla general"
        description={started ? "Fase regular, con los resultados oficiales." : `Todos salen de cero${day ? `: el balón rueda el ${day}` : ""}.`}
      />
      <table className="w-full border-separate border-spacing-y-1 text-sm sm:text-base">
        <thead className="text-xs text-[var(--color-muted-foreground)] sm:text-sm">
          <tr className="[&>th]:font-medium">
            <th scope="col" className="w-9 sm:w-12"><span className="sr-only">Posición</span></th>
            <th scope="col" className="text-left">Equipo</th>
            <th scope="col" className={num}><abbr title="Partidos jugados" className="no-underline">PJ</abbr></th>
            <th scope="col" className={`${num} hidden md:table-cell`}><abbr title="Ganados" className="no-underline">G</abbr></th>
            <th scope="col" className={`${num} hidden md:table-cell`}><abbr title="Empatados" className="no-underline">E</abbr></th>
            <th scope="col" className={`${num} hidden md:table-cell`}><abbr title="Perdidos" className="no-underline">P</abbr></th>
            <th scope="col" className={`${num} hidden lg:table-cell`}><abbr title="Goles a favor y en contra" className="no-underline">Goles</abbr></th>
            <th scope="col" className={num}><abbr title="Diferencia de goles" className="no-underline">DG</abbr></th>
            {started && <th scope="col" className="hidden px-2.5 text-left sm:table-cell">Racha</th>}
            <th scope="col" className="px-1.5 text-center sm:px-2.5">Sigue</th>
            <th scope="col" className={num}><abbr title="Puntos" className="no-underline">Pts</abbr></th>
          </tr>
        </thead>
        <tbody>
          {table.map((r, i) => {
            const zone = zones.find((z) => r.position === z.from);
            const inZone = zones.find((z) => r.position >= z.from && r.position <= z.to);
            const after = zones.length > 0 && r.position === zones.at(-1)!.to + 1;
            const dg = r.goalsFor - r.goalsAgainst;
            const g = next.get(r.name);
            const rival = g && crest.get((g.home === r.name ? g.away : g.home) ?? "");
            return (
              <Fragment key={r.teamId}>
                {(zone || after) && (
                  <tr>
                    <th scope="rowgroup" colSpan={12} className={`px-1 pb-1 text-left font-display text-xl ${i ? "pt-6" : "pt-2"}`}>
                      {zone ? zone.label : "Fuera de la Liguilla"}
                    </th>
                  </tr>
                )}
                <tr className="club stagger [&>td]:bg-[var(--color-surface)] [&>td:first-child]:rounded-l-xl [&>td:last-child]:rounded-r-xl" style={{ "--c": r.color, "--i": i } as React.CSSProperties}>
                  <td className={cn("text-center font-display text-xl", inZone && "shadow-[inset_4px_0_0_var(--club)]")}>{started ? r.position : ""}</td>
                  <td className="max-w-0 w-full py-2">
                    <span className="flex items-center gap-3">
                      <Crest name={r.name} crestPath={r.crest} color={r.color} size={32} priority={i < 8} />
                      <span className="truncate font-semibold">{r.name}</span>
                    </span>
                  </td>
                  <td className={num}>{r.played}</td>
                  <td className={`${num} hidden md:table-cell`}>{r.won}</td>
                  <td className={`${num} hidden md:table-cell`}>{r.drawn}</td>
                  <td className={`${num} hidden md:table-cell`}>{r.lost}</td>
                  <td className={`${num} hidden whitespace-nowrap lg:table-cell`}>{r.goalsFor}:{r.goalsAgainst}</td>
                  <td className={num}>{dg > 0 ? `+${dg}` : dg}</td>
                  {started && <td className="hidden whitespace-nowrap px-2.5 sm:table-cell"><FormStrip games={form.get(r.name) ?? []} /></td>}
                  <td className="px-1.5 sm:px-2.5">
                    {g && rival && (
                      <Link href={matchPath(comp.slug, g)} className="press mx-auto grid size-9 place-items-center" prefetch={false} aria-label={`Próximo partido de ${r.name}: contra ${rival.name}`} title={`${g.home === r.name ? "Recibe a" : "Visita a"} ${rival.name}`}>
                        <Crest name={rival.name} crestPath={rival.crest} color={rival.color} size={24} />
                      </Link>
                    )}
                  </td>
                  <td className={`${num} pr-3 font-display text-2xl`}>{r.points}</td>
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
      <AdSlot placement="public-list" />
      <CreateCta />
    </div>
  );
}
