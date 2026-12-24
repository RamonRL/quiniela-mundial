/**
 * Perfil de un participante dentro de una quiniela: dos consultas agregadas
 * sobre su parte del ledger (nunca el ledger entero de la quiniela).
 */
import { and, desc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { matches, poolLeaderboard, poolMembers, pointsLedger, predictions, rounds, teams } from "@/lib/db/schema-v2";

const home = alias(teams, "home");
const away = alias(teams, "away");

export async function playerProfile(poolId: number, userId: string) {
  const [who] = await db
    .select({
      userId: poolMembers.userId,
      name: sql<string>`coalesce(${profiles.nickname}, 'Sin apodo')`,
      avatarUrl: profiles.avatarUrl,
      joinedAt: poolMembers.joinedAt,
      points: sql<number>`coalesce(${poolLeaderboard.points}, 0)`,
      exactCount: sql<number>`coalesce(${poolLeaderboard.exactCount}, 0)`,
      hitCount: sql<number>`coalesce(${poolLeaderboard.hitCount}, 0)`,
      rank: poolLeaderboard.rank,
      prevRank: poolLeaderboard.prevRank,
    })
    .from(poolMembers)
    .innerJoin(profiles, eq(profiles.id, poolMembers.userId))
    .leftJoin(poolLeaderboard, and(eq(poolLeaderboard.poolId, poolMembers.poolId), eq(poolLeaderboard.userId, poolMembers.userId)))
    .where(and(eq(poolMembers.poolId, poolId), eq(poolMembers.userId, userId)));
  if (!who) return null;

  const [perRound, recent, leader, total] = await Promise.all([
    db
      .select({
        round: rounds.name,
        slug: rounds.slug,
        points: sql<number>`sum(${pointsLedger.points})::int`,
        exact: sql<number>`(count(*) filter (where ${pointsLedger.exact}))::int`,
        played: sql<number>`count(*)::int`,
      })
      .from(pointsLedger)
      .innerJoin(matches, eq(matches.id, pointsLedger.matchId))
      .innerJoin(rounds, eq(rounds.id, matches.roundId))
      .where(and(eq(pointsLedger.poolId, poolId), eq(pointsLedger.userId, userId)))
      .groupBy(rounds.id)
      .orderBy(rounds.orderIndex),
    db
      .select({
        matchId: matches.id,
        kickoffAt: matches.kickoffAt,
        home: home.name,
        away: away.name,
        homeCrest: home.crestPath,
        awayCrest: away.crestPath,
        homeColor: home.colorPrimary,
        awayColor: away.colorPrimary,
        homeScore: matches.homeScore,
        awayScore: matches.awayScore,
        pickHome: predictions.homeScore,
        pickAway: predictions.awayScore,
        pickOutcome: predictions.outcome,
        points: sql<number>`coalesce(${pointsLedger.points}, 0)::int`,
        exact: sql<boolean>`coalesce(${pointsLedger.exact}, false)`,
      })
      .from(predictions)
      .innerJoin(matches, and(eq(matches.id, predictions.matchId), eq(matches.status, "finished")))
      .leftJoin(home, eq(home.id, matches.homeTeamId))
      .leftJoin(away, eq(away.id, matches.awayTeamId))
      .leftJoin(pointsLedger, and(eq(pointsLedger.poolId, predictions.poolId), eq(pointsLedger.userId, predictions.userId), eq(pointsLedger.matchId, predictions.matchId)))
      .where(and(eq(predictions.poolId, poolId), eq(predictions.userId, userId)))
      .orderBy(desc(matches.kickoffAt))
      .limit(12),
    db.select({ points: poolLeaderboard.points }).from(poolLeaderboard).where(and(eq(poolLeaderboard.poolId, poolId), eq(poolLeaderboard.rank, 1))).limit(1),
    db.select({ n: sql<number>`count(*)::int` }).from(poolMembers).where(eq(poolMembers.poolId, poolId)),
  ]);
  return { who, perRound, recent, leaderPoints: leader[0]?.points ?? 0, members: total[0]?.n ?? 0 };
}

/** Resumen de una jornada para la imagen compartible: puntos, exactos y puesto actual. */
export async function roundSummary(poolId: number, userId: string, seasonId: number, roundSlug: string) {
  const [row] = await db
    .select({
      roundName: rounds.name,
      points: sql<number>`coalesce(sum(${pointsLedger.points}), 0)::int`,
      exact: sql<number>`(count(*) filter (where ${pointsLedger.exact}))::int`,
      played: sql<number>`count(${pointsLedger.matchId})::int`,
    })
    .from(rounds)
    .innerJoin(matches, eq(matches.roundId, rounds.id))
    .leftJoin(pointsLedger, and(eq(pointsLedger.matchId, matches.id), eq(pointsLedger.poolId, poolId), eq(pointsLedger.userId, userId)))
    .where(and(eq(rounds.seasonId, seasonId), eq(rounds.slug, roundSlug)))
    .groupBy(rounds.id)
    .limit(1);
  return row ?? null;
}
