/**
 * Carga (o actualiza) una temporada desde API-Football al esquema `app`.
 * Idempotente; no toca partidos con result_source='manual'. La usan
 * `scripts/v2/seed-season.ts` y el cron diario `/api/v2/cron/seed`.
 */
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { competitions, matches, rounds, seasons, stages, teams } from "@/lib/db/schema-v2";
import { afFetch } from "@/lib/sports/api-football";
import { CLUBS } from "./clubs";
import type { CompetitionSeed, SeasonSeed } from "./competitions";
import { assignLegs, mapRound, mapStatus, scoreAt90, slugify, tieKey, type AfFixtureFull } from "./provider-mapping";

export async function seedSeason(comp: CompetitionSeed, seasonSeed: SeasonSeed): Promise<string> {
  const [c] = await db
    .insert(competitions)
    .values({ slug: comp.slug, name: comp.name, shortName: comp.shortName, countryCode: comp.countryCode, defaultTz: comp.defaultTz, providerLeagueId: comp.providerLeagueId, enabled: comp.enabled })
    .onConflictDoUpdate({ target: competitions.slug, set: { name: comp.name, shortName: comp.shortName, defaultTz: comp.defaultTz, providerLeagueId: comp.providerLeagueId, enabled: comp.enabled } })
    .returning();
  
  const [season] = await db
    .insert(seasons)
    .values({ competitionId: c.id, slug: seasonSeed.slug, name: seasonSeed.name, providerSeason: seasonSeed.providerSeason, providerRounds: seasonSeed.providerRounds })
    .onConflictDoUpdate({ target: [seasons.competitionId, seasons.slug], set: { name: seasonSeed.name, providerSeason: seasonSeed.providerSeason, providerRounds: seasonSeed.providerRounds } })
    .returning();
  
  const params = { league: comp.providerLeagueId, season: seasonSeed.providerSeason };
  
  // ── Equipos ──
  type AfTeamItem = { team: { id: number; name: string; code: string | null } };
  const teamItems = await afFetch<AfTeamItem[]>("/teams", params);
  const teamId = new Map<number, number>();
  for (const { team } of teamItems) {
    const own = CLUBS[team.id];
    const [t] = await db
      .insert(teams)
      .values({ providerTeamId: team.id, slug: slugify(team.name), countryCode: comp.countryCode, ...(own ?? { name: team.name, shortName: (team.code ?? team.name.slice(0, 3)).toUpperCase() }) })
      .onConflictDoUpdate({ target: teams.providerTeamId, set: own ?? { name: team.name } })
      .returning({ id: teams.id });
    teamId.set(team.id, t.id);
  }
  
  // ── Partidos ──
  const fixtures = await afFetch<AfFixtureFull[]>("/fixtures", params);
  const unmapped = new Map<string, number>();
  const mapped = fixtures.flatMap((f) => {
    const r = mapRound(f.league.round, seasonSeed.providerRounds);
    if (!r) unmapped.set(f.league.round, (unmapped.get(f.league.round) ?? 0) + 1);
    return r ? [{ f, r }] : [];
  });
  
  const legs = assignLegs(
    mapped.filter((m) => m.r.twoLegged).map(({ f }) => ({ id: f.fixture.id, tie: tieKey(f.teams.home.id, f.teams.away.id), date: f.fixture.date })),
  );
  
  const stageIds = new Map<string, number>();
  const roundIds = new Map<string, number>();
  let upserted = 0;
  for (const { f, r } of mapped) {
    if (!stageIds.has(r.stage)) {
      const [s] = await db
        .insert(stages)
        .values({ seasonId: season.id, slug: r.stage, name: r.stageName, kind: r.stageKind, twoLegged: r.twoLegged, orderIndex: r.stageOrder })
        .onConflictDoUpdate({ target: [stages.seasonId, stages.slug], set: { name: r.stageName, kind: r.stageKind, twoLegged: r.twoLegged, orderIndex: r.stageOrder } })
        .returning({ id: stages.id });
      stageIds.set(r.stage, s.id);
    }
    if (!roundIds.has(r.round)) {
      const [rd] = await db
        .insert(rounds)
        .values({ seasonId: season.id, stageId: stageIds.get(r.stage)!, slug: r.round, name: r.roundName, orderIndex: r.roundOrder })
        .onConflictDoUpdate({ target: [rounds.seasonId, rounds.slug], set: { name: r.roundName, orderIndex: r.roundOrder, stageId: stageIds.get(r.stage)! } })
        .returning({ id: rounds.id });
      roundIds.set(r.round, rd.id);
    }
  
    const s90 = scoreAt90(f);
    const status = mapStatus(f.fixture.status.short);
    const row = {
      seasonId: season.id,
      stageId: stageIds.get(r.stage)!,
      roundId: roundIds.get(r.round)!,
      leg: r.twoLegged ? (legs.get(f.fixture.id) ?? null) : null,
      tieKey: r.twoLegged ? tieKey(f.teams.home.id, f.teams.away.id) : null,
      homeTeamId: teamId.get(f.teams.home.id) ?? null,
      awayTeamId: teamId.get(f.teams.away.id) ?? null,
      kickoffAt: new Date(f.fixture.date),
      status,
      homeScore: s90.home,
      awayScore: s90.away,
      homeScoreEt: f.score.extratime.home,
      awayScoreEt: f.score.extratime.away,
      homePens: f.score.penalty.home,
      awayPens: f.score.penalty.away,
      minute: status === "live" ? f.fixture.status.elapsed : null,
      phase: status === "live" ? f.fixture.status.short : null,
      providerFixtureId: f.fixture.id,
      lastSyncedAt: new Date(),
    };
    const { providerFixtureId: _id, ...update } = row;
    await db
      .insert(matches)
      .values(row)
      .onConflictDoUpdate({ target: matches.providerFixtureId, set: update, setWhere: eq(matches.resultSource, "auto") });
    upserted++;
  }
  
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(matches)
    .where(and(eq(matches.seasonId, season.id)));
  const ignored = unmapped.size ? ` Ignoradas ${unmapped.size} rondas sin regla: ${[...unmapped.keys()].join(", ")}.` : "";
  return `${comp.name} · ${seasonSeed.name}: ${teamItems.length} equipos, ${upserted}/${fixtures.length} fixtures del proveedor mapeados, ${n} partidos en BD, ${roundIds.size} jornadas.${ignored}`;
}
