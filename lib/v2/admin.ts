/**
 * Operaciones de administración v2 (solo servidor). Las páginas/acciones
 * llaman a requireAdmin() y registran cada acción en audit_log.
 */
import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import { entitlements, matches, pools, rounds, teams } from "@/lib/db/schema-v2";
import { publishLive } from "./sync";
import { rescoreMatch } from "./scoring";
import type { Tier } from "./rules";

const home = alias(teams, "home");
const away = alias(teams, "away");

/** Partidos de ayer a mañana (los que se suelen corregir). */
export function matchesAroundNow() {
  const now = Date.now();
  return db
    .select({
      id: matches.id, kickoffAt: matches.kickoffAt, status: matches.status, homeScore: matches.homeScore, awayScore: matches.awayScore,
      resultSource: matches.resultSource, lastSyncedAt: matches.lastSyncedAt, home: home.name, away: away.name, round: rounds.name, seasonId: matches.seasonId,
    })
    .from(matches)
    .innerJoin(rounds, eq(rounds.id, matches.roundId))
    .leftJoin(home, eq(home.id, matches.homeTeamId))
    .leftJoin(away, eq(away.id, matches.awayTeamId))
    .where(and(gte(matches.kickoffAt, new Date(now - 36 * 3600_000)), lte(matches.kickoffAt, new Date(now + 36 * 3600_000))))
    .orderBy(matches.kickoffAt);
}

/** Resultado manual (a 90'): el sync deja de tocarlo hasta liberarlo. Repuntúa y publica. */
export async function setManualResult(matchId: number, home: number, away: number, finished: boolean) {
  const [m] = await db
    .update(matches)
    .set({ homeScore: home, awayScore: away, status: finished ? "finished" : "live", resultSource: "manual", minute: null, phase: null, lastSyncedAt: new Date() })
    .where(eq(matches.id, matchId))
    .returning({ seasonId: matches.seasonId });
  if (!m) return null;
  const scored = await rescoreMatch(matchId);
  await publishLive(m.seasonId);
  return scored;
}

/** Devuelve el partido al sync automático (la próxima pasada lo corrige con el proveedor). */
export async function releaseToAuto(matchId: number) {
  await db.update(matches).set({ resultSource: "auto" }).where(eq(matches.id, matchId));
}

export function poolsForAdmin(q: string) {
  return db
    .select({
      id: pools.id, name: pools.name, joinCode: pools.joinCode, createdAt: pools.createdAt,
      members: sql<number>`(select count(*)::int from app.pool_members x where x.pool_id = app.pools.id)`,
      tiers: sql<string>`(select string_agg(e.tier::text || ' (' || e.source::text || ')', ', ') from app.entitlements e where e.pool_id = app.pools.id and e.status = 'active')`,
    })
    .from(pools)
    .where(q ? sql`${pools.name} ilike ${"%" + q + "%"} or ${pools.joinCode} = ${q.toUpperCase()}` : undefined)
    .orderBy(desc(pools.createdAt), desc(pools.id))
    .limit(50);
}

/** Plan activado a mano (ventas por factura/transferencia). Idempotente por referencia. */
export async function grantManualTier(poolId: number, tier: Tier, reference: string) {
  await db
    .insert(entitlements)
    .values({ poolId, tier, source: reference.startsWith("FAC") ? "invoice" : "manual", externalId: reference })
    .onConflictDoNothing({ target: [entitlements.source, entitlements.externalId] });
}
