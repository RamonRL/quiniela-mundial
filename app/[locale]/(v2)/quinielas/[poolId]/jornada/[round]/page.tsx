import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { getPoolForMember } from "@/lib/v2/pools";
import { closedPicksOfPool, deadlines, myPicks, roundMatches, seasonRounds } from "@/lib/v2/predictions";
import { PicksForm, type MatchRow } from "./picks-form";

export const metadata = { robots: { index: false } };

export default async function RoundPage({ params }: { params: Promise<{ poolId: string; round: string }> }) {
  const me = await requireUser();
  const { poolId: raw, round } = await params;
  const data = await getPoolForMember(me.id, Number(raw));
  if (!data) notFound();
  const { pool, season, competition } = data;

  const [matches, rounds] = await Promise.all([roundMatches(season.id, round), seasonRounds(season.id)]);
  if (!matches.length) notFound();
  const picks = await myPicks(pool.id, me.id, matches.map((m) => m.id));
  const closes = deadlines(matches, pool.deadlineMode);
  const byMatch = new Map(picks.map((p) => [p.matchId, p]));
  // Regla de visibilidad: los pronósticos ajenos solo de partidos ya cerrados.
  const now = Date.now();
  const closedIds = matches.filter((m) => closes.get(m.id)!.getTime() <= now).map((m) => m.id);
  const others = await closedPicksOfPool(pool.id, closedIds);

  const idx = rounds.findIndex((r) => r.slug === round);
  const prev = rounds[idx - 1];
  const next = rounds[idx + 1];
  const tz = me.timezone ?? competition.defaultTz;

  const rows: MatchRow[] = matches.map((m) => {
    const p = byMatch.get(m.id);
    return {
      id: m.id,
      kickoffAt: m.kickoffAt.toISOString(),
      closesAt: closes.get(m.id)!.toISOString(),
      status: m.status,
      leg: m.leg,
      minute: m.minute,
      score: m.homeScore != null && m.awayScore != null ? { home: m.homeScore, away: m.awayScore } : null,
      home: m.home?.name ?? "Por definir",
      away: m.away?.name ?? "Por definir",
      homeColor: m.home?.color ?? "#64748b",
      awayColor: m.away?.color ?? "#64748b",
      pick: p ? { home: p.homeScore, away: p.awayScore, outcome: p.outcome as "H" | "D" | "A" | null } : null,
      others: others
        .filter((o) => o.matchId === m.id && o.userId !== me.id)
        .map((o) => ({ name: o.nickname ?? "?", home: o.homeScore, away: o.awayScore, outcome: o.outcome as "H" | "D" | "A" | null })),
    };
  });

  return (
    <div className="grid gap-5">
      <div className="grid gap-1">
        <Link href={`/quinielas/${pool.id}`} className="text-xs text-[var(--color-muted-foreground)] hover:underline">← {pool.name}</Link>
        <div className="flex items-center justify-between gap-2">
          {prev ? <Link className="text-sm hover:underline" href={`/quinielas/${pool.id}/jornada/${prev.slug}`}>‹ {prev.name}</Link> : <span />}
          <h1 className="text-xl font-black">{matches[0].roundName}</h1>
          {next ? <Link className="text-sm hover:underline" href={`/quinielas/${pool.id}/jornada/${next.slug}`}>{next.name} ›</Link> : <span />}
        </div>
        <p className="text-center text-xs text-[var(--color-muted-foreground)]">
          {pool.deadlineMode === "per_round" ? "Cierra al empezar el primer partido de la jornada" : "Cada partido cierra al empezar"} · horarios en {tz}
        </p>
      </div>
      <PicksForm
        poolId={pool.id}
        mode={pool.mode}
        tz={tz}
        rows={rows}
        liveUrl={process.env.NEXT_PUBLIC_DATA_BASE_URL ? `${process.env.NEXT_PUBLIC_DATA_BASE_URL}/v1/${competition.slug}/${season.slug}/live.json` : null}
      />
    </div>
  );
}
