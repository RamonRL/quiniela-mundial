/**
 * Jornadas y pronósticos v2. El cierre se comprueba SIEMPRE en SQL al guardar
 * (por partido o por primer partido de la jornada, según la quiniela).
 */
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { matches, predictions, rounds, teams } from "@/lib/db/schema-v2";
import type { Mode } from "@/lib/scoring/quiniela";
import { validatePick, type PickInput } from "./rules";

const home = alias(teams, "home");
const away = alias(teams, "away");

export async function seasonRounds(seasonId: number) {
  return db
    .select({
      slug: rounds.slug,
      name: rounds.name,
      orderIndex: rounds.orderIndex,
      firstKickoff: sql<Date>`min(${matches.kickoffAt})`,
      pending: sql<number>`count(*) filter (where ${matches.status} <> 'finished')::int`,
    })
    .from(rounds)
    .innerJoin(matches, eq(matches.roundId, rounds.id))
    .where(eq(rounds.seasonId, seasonId))
    .groupBy(rounds.id)
    .orderBy(asc(rounds.orderIndex));
}

/** Jornada "actual": la primera con partidos sin terminar (o la última). */
export function currentRound<T extends { pending: number }>(list: T[]): T | undefined {
  return list.find((r) => r.pending > 0) ?? list.at(-1);
}

export async function roundMatches(seasonId: number, roundSlug: string) {
  return db
    .select({
      id: matches.id,
      kickoffAt: matches.kickoffAt,
      status: matches.status,
      leg: matches.leg,
      homeScore: matches.homeScore,
      awayScore: matches.awayScore,
      minute: matches.minute,
      home: { name: home.name, short: home.shortName, color: home.colorPrimary, color2: home.colorSecondary },
      away: { name: away.name, short: away.shortName, color: away.colorPrimary, color2: away.colorSecondary },
      roundName: rounds.name,
    })
    .from(matches)
    .innerJoin(rounds, eq(rounds.id, matches.roundId))
    .leftJoin(home, eq(home.id, matches.homeTeamId))
    .leftJoin(away, eq(away.id, matches.awayTeamId))
    .where(and(eq(matches.seasonId, seasonId), eq(rounds.slug, roundSlug)))
    .orderBy(asc(matches.kickoffAt), asc(matches.id));
}

export async function myPicks(poolId: number, userId: string, matchIds: number[]) {
  if (!matchIds.length) return [];
  return db
    .select()
    .from(predictions)
    .where(and(eq(predictions.poolId, poolId), eq(predictions.userId, userId), inArray(predictions.matchId, matchIds)));
}

/** Momento de cierre de cada partido según el modo de cierre de la quiniela. */
export function deadlines(list: { id: number; kickoffAt: Date }[], deadlineMode: "per_match" | "per_round") {
  const first = Math.min(...list.map((m) => m.kickoffAt.getTime()));
  return new Map(list.map((m) => [m.id, deadlineMode === "per_round" ? new Date(first) : m.kickoffAt]));
}

/**
 * Guarda los pronósticos de una jornada en bloque. Idempotente (upsert).
 * Los partidos ya cerrados o de otra temporada se descartan en SQL.
 */
export async function savePicks(
  pool: { id: number; seasonId: number; mode: Mode; deadlineMode: "per_match" | "per_round" },
  userId: string,
  input: PickInput[],
): Promise<{ saved: number; rejected: number }> {
  const valid = input.map((p) => validatePick(pool.mode, p)).filter((p) => p != null);
  if (!valid.length) return { saved: 0, rejected: input.length };

  const values = sql.join(
    valid.map((p) => sql`(${p.matchId}::int, ${p.homeScore}::smallint, ${p.awayScore}::smallint, ${p.outcome}::char(1))`),
    sql`, `,
  );
  const closesAt =
    pool.deadlineMode === "per_round"
      ? sql`(select min(x.kickoff_at) from app.matches x where x.round_id = m.round_id)`
      : sql`m.kickoff_at`;
  const rows = await db.execute<{ match_id: number }>(sql`
    insert into app.predictions (pool_id, user_id, match_id, home_score, away_score, outcome, updated_at)
    select ${pool.id}, ${userId}::uuid, v.match_id, v.h, v.a, v.o, now()
    from (values ${values}) as v(match_id, h, a, o)
    join app.matches m on m.id = v.match_id and m.season_id = ${pool.seasonId}
    where ${closesAt} > now()
    on conflict (pool_id, user_id, match_id) do update
      set home_score = excluded.home_score, away_score = excluded.away_score,
          outcome = excluded.outcome, updated_at = now()
    returning match_id
  `);
  const saved = rows.length;
  return { saved, rejected: input.length - saved };
}

/**
 * Pronósticos de TODOS los miembros, solo de partidos ya cerrados (la página
 * calcula cuáles con `deadlines`). Nunca se envían los de partidos abiertos.
 */
export async function closedPicksOfPool(poolId: number, closedMatchIds: number[]) {
  if (!closedMatchIds.length) return [];
  return db
    .select({
      matchId: predictions.matchId,
      userId: predictions.userId,
      nickname: profiles.nickname,
      homeScore: predictions.homeScore,
      awayScore: predictions.awayScore,
      outcome: predictions.outcome,
    })
    .from(predictions)
    .innerJoin(profiles, eq(profiles.id, predictions.userId))
    .where(and(eq(predictions.poolId, poolId), inArray(predictions.matchId, closedMatchIds)));
}
