import { AdSlot } from "@/components/v2/ad-slot";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Crest } from "@/components/v2/crest";
import { CompetitionHeader, CreateCta } from "@/components/v2/public-ui";
import { currentSeason, getCompetition, regularStandings } from "@/lib/v2/public";

/** Zonas de clasificación por competición (formato vigente). */
const ZONES: Record<string, { from: number; to: number; label: string; color: string }[]> = {
  "liga-mx": [
    { from: 1, to: 6, label: "Liguilla directa", color: "var(--color-pitch)" },
    { from: 7, to: 10, label: "Play-In", color: "var(--color-accent)" },
  ],
};

export const revalidate = 300;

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
  const table = await regularStandings(season.id);

  const zones = ZONES[comp.slug] ?? [];
  const zoneOf = (pos: number) => zones.find((z) => pos >= z.from && pos <= z.to);

  return (
    <div className="grid gap-6">
      <CompetitionHeader comp={comp} season={season.name} active="tabla" title="Tabla general" description="Fase regular, calculada con los resultados oficiales." />
      <div className="overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
        <table className="w-full text-sm tabular">
          <thead className="bg-[var(--color-surface-2)] font-mono text-[0.6rem] uppercase tracking-[0.2em] text-[var(--color-muted-foreground)]">
            <tr>
              <th className="px-3 py-2.5 text-left">#</th>
              <th className="px-2 py-2.5 text-left">Equipo</th>
              <th className="px-2 py-2.5">PJ</th>
              <th className="px-2 py-2.5">G</th>
              <th className="px-2 py-2.5">E</th>
              <th className="px-2 py-2.5">P</th>
              <th className="hidden px-2 py-2.5 sm:table-cell">GF</th>
              <th className="hidden px-2 py-2.5 sm:table-cell">GC</th>
              <th className="px-2 py-2.5">DG</th>
              <th className="px-3 py-2.5">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {table.map((r) => {
              const z = zoneOf(r.position);
              const dg = r.goalsFor - r.goalsAgainst;
              return (
                <tr key={r.teamId} className="transition hover:bg-[var(--color-surface-2)]">
                  <td className="relative px-3 py-2.5">
                    {z && <span aria-hidden className="absolute inset-y-1 left-0 w-1 rounded-r" style={{ background: z.color }} />}
                    <span className="font-display text-lg">{r.position}</span>
                  </td>
                  <td className="px-2 py-2.5">
                    <span className="flex items-center gap-2.5">
                      <Crest name={r.name} crestPath={r.crest} color={r.color} size={26} />
                      <span className="font-medium">{r.name}</span>
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-center">{r.played}</td>
                  <td className="px-2 py-2.5 text-center">{r.won}</td>
                  <td className="px-2 py-2.5 text-center">{r.drawn}</td>
                  <td className="px-2 py-2.5 text-center">{r.lost}</td>
                  <td className="hidden px-2 py-2.5 text-center sm:table-cell">{r.goalsFor}</td>
                  <td className="hidden px-2 py-2.5 text-center sm:table-cell">{r.goalsAgainst}</td>
                  <td className="px-2 py-2.5 text-center">{dg > 0 ? `+${dg}` : dg}</td>
                  <td className="px-3 py-2.5 text-center font-display text-xl">{r.points}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {zones.length > 0 && (
        <ul className="flex flex-wrap gap-4 text-xs text-[var(--color-muted-foreground)]">
          {zones.map((z) => (
            <li key={z.label} className="flex items-center gap-2">
              <span className="size-3 rounded-sm" style={{ background: z.color }} /> {z.label}
            </li>
          ))}
        </ul>
      )}
      <AdSlot placement="public-list" />
      <CreateCta />
    </div>
  );
}
