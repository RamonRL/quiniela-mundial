import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { getPoolForMember } from "@/lib/v2/pools";
import { canUse } from "@/lib/v2/rules";
import { closedPicksOfPool, deadlines, importCandidate, myPicks, roundMatches, seasonRounds } from "@/lib/v2/predictions";
import type { MatchRow } from "./picks-form";

/** Datos de una jornada para un miembro (vista de tarjetas y paso a paso). */
export async function loadRound(params: Promise<{ poolId: string; round: string }>) {
  const me = await requireUser();
  const { poolId: raw, round } = await params;
  const data = await getPoolForMember(me.id, Number(raw));
  if (!data) notFound();
  const { pool, season, competition } = data;

  const [matches, rounds] = await Promise.all([roundMatches(season.id, round), seasonRounds(season.id)]);
  if (!matches.length) notFound();
  const closes = deadlines(matches, pool.deadlineMode);
  const now = Date.now();
  // Regla de visibilidad: los pronósticos ajenos solo de partidos ya cerrados.
  const closedIds = matches.filter((m) => closes.get(m.id)!.getTime() <= now).map((m) => m.id);
  const openIds = matches.filter((m) => closes.get(m.id)!.getTime() > now).map((m) => m.id);
  const [picks, others, importFrom] = await Promise.all([
    myPicks(pool.id, me.id, matches.map((m) => m.id)),
    closedPicksOfPool(pool.id, closedIds),
    importCandidate(pool.id, me.id, pool.mode, openIds),
  ]);
  const byMatch = new Map(picks.map((p) => [p.matchId, p]));
  const tz = me.timezone ?? competition.defaultTz;
  const team = (t: (typeof matches)[number]["home"]) => ({ name: t?.name ?? "Por definir", short: t?.short ?? null, crest: t?.crest ?? null, color: t?.color ?? "#64748b" });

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
      home: team(m.home),
      away: team(m.away),
      pick: p ? { home: p.homeScore, away: p.awayScore, outcome: p.outcome as "H" | "D" | "A" | null } : null,
      others: others
        .filter((o) => o.matchId === m.id && o.userId !== me.id)
        .map((o) => ({ name: o.nickname ?? "?", home: o.homeScore, away: o.awayScore, outcome: o.outcome as "H" | "D" | "A" | null })),
    };
  });

  const liveUrl = process.env.NEXT_PUBLIC_DATA_BASE_URL ? `${process.env.NEXT_PUBLIC_DATA_BASE_URL}/v1/${competition.slug}/${season.slug}/live.json` : null;
  const hideAds = canUse(data.tier, "no_ads");
  return { me, pool, season, competition, round, rounds, matches, rows, openIds, importFrom, tz, liveUrl, hideAds };
}
