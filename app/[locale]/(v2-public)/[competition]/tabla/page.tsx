import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentSeason, getCompetition, regularStandings } from "@/lib/v2/public";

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

  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <h1 className="text-2xl font-black">Tabla general {comp.name} · {season.name}</h1>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          Fase regular. <Link className="underline" href={`/${comp.slug}/calendario`}>Ver calendario</Link>
        </p>
      </div>
      <div className="overflow-x-auto rounded-lg border border-[var(--color-border)]">
        <table className="w-full text-sm tabular-nums">
          <thead className="bg-[var(--color-surface-2)] text-xs uppercase text-[var(--color-muted-foreground)]">
            <tr>
              <th className="px-2 py-2 text-left">#</th>
              <th className="px-2 py-2 text-left">Equipo</th>
              <th className="px-2 py-2">PJ</th>
              <th className="px-2 py-2">G</th>
              <th className="px-2 py-2">E</th>
              <th className="px-2 py-2">P</th>
              <th className="hidden px-2 py-2 sm:table-cell">GF</th>
              <th className="hidden px-2 py-2 sm:table-cell">GC</th>
              <th className="px-2 py-2">DG</th>
              <th className="px-2 py-2">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {table.map((r) => (
              <tr key={r.teamId}>
                <td className="px-2 py-2">{r.position}</td>
                <td className="px-2 py-2">
                  <span className="flex items-center gap-2">
                    <span aria-hidden className="size-3 rounded-full" style={{ background: r.color }} />
                    {r.name}
                  </span>
                </td>
                <td className="px-2 py-2 text-center">{r.played}</td>
                <td className="px-2 py-2 text-center">{r.won}</td>
                <td className="px-2 py-2 text-center">{r.drawn}</td>
                <td className="px-2 py-2 text-center">{r.lost}</td>
                <td className="hidden px-2 py-2 text-center sm:table-cell">{r.goalsFor}</td>
                <td className="hidden px-2 py-2 text-center sm:table-cell">{r.goalsAgainst}</td>
                <td className="px-2 py-2 text-center">{r.goalsFor - r.goalsAgainst}</td>
                <td className="px-2 py-2 text-center font-bold">{r.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
