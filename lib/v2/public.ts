/**
 * Datos de las páginas públicas (calendario, tabla). Compartidos por todos los
 * usuarios: se sirven desde páginas cacheadas (ISR), nunca personalizadas.
 */
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { cache } from "react";
import { db } from "@/lib/db";
import { competitions, matches, rounds, seasons, stages, teams } from "@/lib/db/schema-v2";
import { computeStandings } from "./standings";
import { slugify } from "./provider-mapping";

export const getCompetition = cache(async (slug: string) => {
  const [c] = await db.select().from(competitions).where(eq(competitions.slug, slug));
  return c ?? null;
});

const seasonsWithMatches = cache(async (competitionId: number) => {
  const list = await db
    .select({
      id: seasons.id,
      slug: seasons.slug,
      name: seasons.name,
      pending: sql<number>`count(${matches.id}) filter (where ${matches.status} <> 'finished')::int`,
      total: sql<number>`count(${matches.id})::int`,
      lastKickoff: sql<Date | null>`max(${matches.kickoffAt})`,
    })
    .from(seasons)
    .leftJoin(matches, eq(matches.seasonId, seasons.id))
    .where(eq(seasons.competitionId, competitionId))
    .groupBy(seasons.id)
    .orderBy(desc(seasons.id));
  return list.filter((s) => s.total > 0);
});

/** Temporada vigente: la más reciente con partidos sin terminar; si no, la última jugada. */
export async function currentSeason(competitionId: number) {
  const list = await seasonsWithMatches(competitionId);
  return list.find((s) => s.pending > 0) ?? list[0] ?? null;
}

/** El torneo anterior al vigente: lo que se enseña mientras el nuevo no tiene datos. */
export async function previousSeason(competitionId: number) {
  const list = await seasonsWithMatches(competitionId);
  const current = await currentSeason(competitionId);
  return list[list.findIndex((s) => s.id === current?.id) + 1] ?? null;
}

const home = alias(teams, "home");
const away = alias(teams, "away");

export async function seasonSchedule(seasonId: number) {
  return db
    .select({
      id: matches.id,
      kickoffAt: matches.kickoffAt,
      status: matches.status,
      leg: matches.leg,
      homeScore: matches.homeScore,
      awayScore: matches.awayScore,
      homeScoreEt: matches.homeScoreEt,
      awayScoreEt: matches.awayScoreEt,
      homePens: matches.homePens,
      awayPens: matches.awayPens,
      home: home.name,
      away: away.name,
      homeColor: home.colorPrimary,
      awayColor: away.colorPrimary,
      homeCrest: home.crestPath,
      awayCrest: away.crestPath,
      roundSlug: rounds.slug,
      roundName: rounds.name,
      roundOrder: rounds.orderIndex,
    })
    .from(matches)
    .innerJoin(rounds, eq(rounds.id, matches.roundId))
    .leftJoin(home, eq(home.id, matches.homeTeamId))
    .leftJoin(away, eq(away.id, matches.awayTeamId))
    .where(eq(matches.seasonId, seasonId))
    .orderBy(asc(rounds.orderIndex), asc(matches.kickoffAt), asc(matches.id));
}

/** Tabla general de la fase regular, calculada a partir de los resultados. */
export async function regularStandings(seasonId: number) {
  const regular = await db
    .select({ id: stages.id })
    .from(stages)
    .where(and(eq(stages.seasonId, seasonId), eq(stages.kind, "regular")));
  if (!regular.length) return [];
  const ms = await db
    .select({ homeTeamId: matches.homeTeamId, awayTeamId: matches.awayTeamId, homeScore: matches.homeScore, awayScore: matches.awayScore, status: matches.status })
    .from(matches)
    .where(inArray(matches.stageId, regular.map((s) => s.id)));
  const teamIds = [...new Set(ms.flatMap((m) => [m.homeTeamId, m.awayTeamId]).filter((x): x is number => x != null))];
  const finished = ms.flatMap((m) =>
    m.status === "finished" && m.homeTeamId && m.awayTeamId && m.homeScore != null && m.awayScore != null
      ? [{ homeTeamId: m.homeTeamId, awayTeamId: m.awayTeamId, homeScore: m.homeScore, awayScore: m.awayScore }]
      : [],
  );
  const names = teamIds.length
    ? await db.select({ id: teams.id, name: teams.name, color: teams.colorPrimary, crest: teams.crestPath }).from(teams).where(inArray(teams.id, teamIds))
    : [];
  const byId = new Map(names.map((t) => [t.id, t]));
  return computeStandings(teamIds, finished).map((r) => ({ ...r, name: byId.get(r.teamId)?.name ?? "?", color: byId.get(r.teamId)?.color ?? "#64748b", crest: byId.get(r.teamId)?.crest ?? null }));
}

/** URL pública de un partido: /{comp}/partido/{id}-{local}-vs-{visitante}. */
export function matchPath(competitionSlug: string, m: { id: number; home: string | null; away: string | null }) {
  return `/${competitionSlug}/partido/${m.id}-${slugify(m.home ?? "por-definir")}-vs-${slugify(m.away ?? "por-definir")}`;
}

/** Un partido con sus equipos, jornada y temporada (para la página pública). */
export async function publicMatch(competitionId: number, matchId: number) {
  const [m] = await db
    .select({
      id: matches.id,
      kickoffAt: matches.kickoffAt,
      status: matches.status,
      minute: matches.minute,
      leg: matches.leg,
      homeScore: matches.homeScore,
      awayScore: matches.awayScore,
      homePens: matches.homePens,
      awayPens: matches.awayPens,
      home: home.name,
      away: away.name,
      homeColor: home.colorPrimary,
      awayColor: away.colorPrimary,
      homeCrest: home.crestPath,
      awayCrest: away.crestPath,
      roundSlug: rounds.slug,
      roundName: rounds.name,
      seasonName: seasons.name,
      homeProviderId: home.providerTeamId,
      awayProviderId: away.providerTeamId,
      seasonSlug: seasons.slug,
      seasonId: seasons.id,
    })
    .from(matches)
    .innerJoin(rounds, eq(rounds.id, matches.roundId))
    .innerJoin(seasons, eq(seasons.id, matches.seasonId))
    .leftJoin(home, eq(home.id, matches.homeTeamId))
    .leftJoin(away, eq(away.id, matches.awayTeamId))
    .where(and(eq(matches.id, matchId), eq(seasons.competitionId, competitionId)));
  return m ?? null;
}

/** Para el sitemap: competiciones habilitadas con jornadas y partidos de la temporada vigente. */
export async function sitemapEntries() {
  const comps = await db.select().from(competitions).where(eq(competitions.enabled, true));
  const out: { comp: string; rounds: string[]; matches: { id: number; home: string | null; away: string | null; kickoffAt: Date }[] }[] = [];
  for (const c of comps) {
    const s = await currentSeason(c.id);
    if (!s) continue;
    const sched = await seasonSchedule(s.id);
    out.push({ comp: c.slug, rounds: [...new Set(sched.map((m) => m.roundSlug))], matches: sched });
  }
  return out;
}
