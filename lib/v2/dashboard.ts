/**
 * Portada de una quiniela: pocas consultas indexadas (docs/v2/PLAN-VISUAL.md §0).
 * El directo del hero se refresca en cliente con live.json, no aquí.
 */
import { and, asc, desc, eq, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { matches, pointsLedger, predictions, rounds, teams } from "@/lib/db/schema-v2";
import { cachedPerPool } from "./pool-cache";
import { regularStandings } from "./public";

const home = alias(teams, "home");
const away = alias(teams, "away");

/** Partidos en vivo y los próximos (con mi pronóstico), para el hero y la tira de contexto. */
export async function heroMatches(seasonId: number, poolId: number, userId: string) {
  return db
    .select({
      id: matches.id,
      kickoffAt: matches.kickoffAt,
      status: matches.status,
      minute: matches.minute,
      homeScore: matches.homeScore,
      awayScore: matches.awayScore,
      leg: matches.leg,
      // Con cierre por jornada manda el primer partido de la jornada.
      roundStart: sql<string>`(select min(x.kickoff_at) from app.matches x where x.round_id = ${matches.roundId})`,
      roundSlug: rounds.slug,
      roundName: rounds.name,
      home: { name: home.name, short: home.shortName, crest: home.crestPath, color: home.colorPrimary },
      away: { name: away.name, short: away.shortName, crest: away.crestPath, color: away.colorPrimary },
      pickHome: predictions.homeScore,
      pickAway: predictions.awayScore,
      pickOutcome: predictions.outcome,
    })
    .from(matches)
    .innerJoin(rounds, eq(rounds.id, matches.roundId))
    .leftJoin(home, eq(home.id, matches.homeTeamId))
    .leftJoin(away, eq(away.id, matches.awayTeamId))
    .leftJoin(predictions, and(eq(predictions.poolId, poolId), eq(predictions.userId, userId), eq(predictions.matchId, matches.id)))
    .where(
      and(
        eq(matches.seasonId, seasonId),
        or(eq(matches.status, "live"), and(eq(matches.status, "scheduled"), sql`${matches.kickoffAt} > now() - interval '3 hours'`)),
      ),
    )
    .orderBy(sql`(${matches.status} = 'live') desc`, asc(matches.kickoffAt))
    .limit(6);
}

/** Últimos partidos puntuados en la quiniela: cuántos sumaron y quién clavó el marcador. */
export function recentActivity(poolId: number) {
  return cachedPerPool("activity", poolId, () => recentActivityFresh(poolId));
}

async function recentActivityFresh(poolId: number) {
  return db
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
      scored: sql<number>`(count(*) filter (where ${pointsLedger.points} > 0))::int`,
      total: sql<number>`count(*)::int`,
      exactNames: sql<string[]>`coalesce(array_agg(coalesce(pr.nickname, '?') order by pr.nickname) filter (where ${pointsLedger.exact}), '{}')`,
    })
    .from(pointsLedger)
    .innerJoin(matches, eq(matches.id, pointsLedger.matchId))
    .leftJoin(home, eq(home.id, matches.homeTeamId))
    .leftJoin(away, eq(away.id, matches.awayTeamId))
    .leftJoin(sql`public.profiles pr`, sql`pr.id = ${pointsLedger.userId}`)
    .where(eq(pointsLedger.poolId, poolId))
    .groupBy(matches.id, home.id, away.id)
    .orderBy(desc(matches.kickoffAt))
    .limit(4);
}

/** Tabla general compartida por todas las quinielas de la temporada (5 min de caché). */
export const cachedStandings = (seasonId: number) =>
  unstable_cache(() => regularStandings(seasonId), ["v2-standings", String(seasonId)], { revalidate: 300 })();
