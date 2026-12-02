import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentSeason, getCompetition, matchPath, seasonSchedule } from "@/lib/v2/public";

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

  const fmt = new Intl.DateTimeFormat("es-MX", { timeZone: comp.defaultTz, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const byRound = Map.groupBy(schedule, (m) => m.roundSlug);

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-black">Calendario {comp.name} · {season.name}</h1>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          Horarios del centro de México. <Link className="underline" href={`/${comp.slug}/tabla`}>Ver tabla general</Link>
        </p>
      </div>
      {[...byRound.values()].map((ms) => (
        <section key={ms[0].roundSlug} id={ms[0].roundSlug} className="grid gap-2">
          <h2 className="font-display text-lg font-bold">
            <Link className="hover:underline" href={`/${comp.slug}/jornada/${ms[0].roundSlug}`}>{ms[0].roundName}</Link>
          </h2>
          <ul className="divide-y divide-[var(--color-border)] rounded-lg border border-[var(--color-border)]">
            {ms.map((m) => (
              <li key={m.id}>
                <Link href={matchPath(comp.slug, m)} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2.5 text-sm hover:bg-[var(--color-surface-2)]">
                <span className="truncate text-right">{m.home ?? "Por definir"}</span>
                <span className="min-w-20 text-center font-mono font-bold tabular-nums">
                  {m.status === "finished" || m.status === "live" ? `${m.homeScore} - ${m.awayScore}` : fmt.format(m.kickoffAt)}
                  {m.status === "live" && <span className="block text-[10px] text-[var(--color-arena)]">EN VIVO</span>}
                  {m.leg && <span className="block text-[10px] font-normal text-[var(--color-muted-foreground)]">{m.leg === 1 ? "Ida" : "Vuelta"}</span>}
                </span>
                <span className="truncate">{m.away ?? "Por definir"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
