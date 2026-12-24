/**
 * Quinielas v2: crear, unirse, listar y ranking. Solo servidor.
 */
import { and, asc, eq, inArray, or, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { competitions, entitlements, poolLeaderboard, poolMembers, pools, seasons } from "@/lib/db/schema-v2";
import type { Mode } from "@/lib/scoring/quiniela";
import { cachedPerPool, invalidatePools } from "./pool-cache";
import { containsMoneyOrPrize, effectiveTier, newInviteToken, newJoinCode, normalizeJoinCode, TIER_MEMBER_LIMIT, type Tier } from "./rules";

export type PoolError = "invalid_name" | "money_or_prize" | "season_closed" | "not_found" | "full";

export async function createPool(
  userId: string,
  input: { name: string; seasonId: number; mode: Mode; deadlineMode: "per_match" | "per_round" },
): Promise<{ ok: true; poolId: number; joinCode: string } | { ok: false; error: PoolError }> {
  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 3 || name.length > 60) return { ok: false, error: "invalid_name" };
  if (containsMoneyOrPrize(name)) return { ok: false, error: "money_or_prize" };
  if (!(await openSeasons()).some((s) => s.id === input.seasonId)) return { ok: false, error: "season_closed" };

  // El código de 6 caracteres puede colisionar (raro): reintentamos.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const joinCode = newJoinCode();
      const poolId = await db.transaction(async (tx) => {
        const [p] = await tx
          .insert(pools)
          .values({ name, seasonId: input.seasonId, mode: input.mode, deadlineMode: input.deadlineMode, ownerId: userId, inviteToken: newInviteToken(), joinCode })
          .returning({ id: pools.id });
        await tx.insert(poolMembers).values({ poolId: p.id, userId, role: "owner" });
        return p.id;
      });
      return { ok: true, poolId, joinCode };
    } catch (e) {
      if (!String((e as Error).message).includes("join_code")) throw e;
    }
  }
  throw new Error("No se pudo generar un código de quiniela único");
}

async function poolTier(poolId: number): Promise<Tier> {
  const rows = await db
    .select({ tier: entitlements.tier })
    .from(entitlements)
    .where(and(eq(entitlements.poolId, poolId), eq(entitlements.status, "active")));
  return effectiveTier(rows.map((r) => r.tier));
}

/** Unirse por código (6 caracteres) o por token del enlace de invitación. */
export async function joinPool(
  userId: string,
  codeOrToken: string,
): Promise<{ ok: true; poolId: number } | { ok: false; error: PoolError }> {
  const code = normalizeJoinCode(codeOrToken);
  const [pool] = await db
    .select({ id: pools.id })
    .from(pools)
    .where(code ? or(eq(pools.joinCode, code), eq(pools.inviteToken, codeOrToken)) : eq(pools.inviteToken, codeOrToken.trim()));
  if (!pool) return { ok: false, error: "not_found" };

  const limit = TIER_MEMBER_LIMIT[await poolTier(pool.id)];
  return db.transaction(async (tx) => {
    // Bloqueo de la fila de la quiniela: dos altas simultáneas no superan el tope.
    await tx.execute(sql`select id from app.pools where id = ${pool.id} for update`);
    const [already] = await tx
      .select({ userId: poolMembers.userId })
      .from(poolMembers)
      .where(and(eq(poolMembers.poolId, pool.id), eq(poolMembers.userId, userId)));
    if (already) return { ok: true as const, poolId: pool.id };
    const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(poolMembers).where(eq(poolMembers.poolId, pool.id));
    if (limit != null && n >= limit) return { ok: false as const, error: "full" as const };
    await tx.insert(poolMembers).values({ poolId: pool.id, userId });
    invalidatePools([pool.id]);
    return { ok: true as const, poolId: pool.id };
  });
}

/**
 * Quinielas del usuario con lo que pinta el shell (cacheado por petición: el
 * layout y la página comparten una sola consulta). `pending` = partidos de los
 * próximos 7 días aún abiertos sin pronóstico.
 */
export const myPools = cache(async (userId: string) => {
  return db
    .select({
      id: pools.id,
      name: pools.name,
      mode: pools.mode,
      brandLogoUrl: pools.brandLogoUrl,
      role: poolMembers.role,
      seasonName: seasons.name,
      competitionName: competitions.name,
      competitionSlug: competitions.slug,
      members: sql<number>`(select count(*)::int from app.pool_members x where x.pool_id = app.pools.id)`,
      myRank: poolLeaderboard.rank,
      myPoints: poolLeaderboard.points,
      announcement: pools.announcement,
      brandLogoLightUrl: pools.brandLogoLightUrl,
      pending: sql<number>`(select count(*)::int from app.matches m
        where m.season_id = app.pools.season_id and m.kickoff_at > now() and m.kickoff_at < now() + interval '7 days'
          and not exists (select 1 from app.predictions p where p.pool_id = app.pools.id and p.user_id = ${userId}::uuid and p.match_id = m.id))`,
    })
    .from(poolMembers)
    .innerJoin(pools, eq(pools.id, poolMembers.poolId))
    .innerJoin(seasons, eq(seasons.id, pools.seasonId))
    .innerJoin(competitions, eq(competitions.id, seasons.competitionId))
    .leftJoin(poolLeaderboard, and(eq(poolLeaderboard.poolId, pools.id), eq(poolLeaderboard.userId, userId)))
    .where(eq(poolMembers.userId, userId))
    .orderBy(asc(pools.createdAt));
});

/** La quiniela si el usuario es miembro; null si no (no revela si existe). */
export async function getPoolForMember(userId: string, poolId: number) {
  const [row] = await db
    .select({ pool: pools, season: seasons, competition: competitions, role: poolMembers.role })
    .from(poolMembers)
    .innerJoin(pools, eq(pools.id, poolMembers.poolId))
    .innerJoin(seasons, eq(seasons.id, pools.seasonId))
    .innerJoin(competitions, eq(competitions.id, seasons.competitionId))
    .where(and(eq(poolMembers.poolId, poolId), eq(poolMembers.userId, userId)));
  if (!row) return null;
  const tier = await poolTier(poolId);
  return { ...row, tier, memberLimit: TIER_MEMBER_LIMIT[tier] };
}

/** Ranking: lectura de la tabla materializada; miembros sin puntos al final. */
/** Ranking de la quiniela (caché compartida por sus miembros, ver pool-cache). */
export function poolRanking(poolId: number) {
  return cachedPerPool("ranking-v2", poolId, () => poolRankingFresh(poolId));
}

async function poolRankingFresh(poolId: number) {
  return db
    .select({
      userId: poolMembers.userId,
      // Nunca el correo: estas filas llegan al navegador de todos los miembros.
      name: sql<string>`coalesce(${profiles.nickname}, 'Sin apodo')`,
      avatarUrl: profiles.avatarUrl,
      points: sql<number>`coalesce(${poolLeaderboard.points}, 0)`,
      exactCount: sql<number>`coalesce(${poolLeaderboard.exactCount}, 0)`,
      hitCount: sql<number>`coalesce(${poolLeaderboard.hitCount}, 0)`,
      rank: poolLeaderboard.rank,
      prevRank: poolLeaderboard.prevRank,
    })
    .from(poolMembers)
    .innerJoin(profiles, eq(profiles.id, poolMembers.userId))
    .leftJoin(poolLeaderboard, and(eq(poolLeaderboard.poolId, poolMembers.poolId), eq(poolLeaderboard.userId, poolMembers.userId)))
    .where(eq(poolMembers.poolId, poolId))
    .orderBy(sql`${poolLeaderboard.rank} asc nulls last`, asc(profiles.nickname));
}

/**
 * Temporadas en las que se puede crear quiniela: competición habilitada y con
 * partidos por jugar (el estado de la temporada no se actualiza al terminar).
 */
export function openSeasons() {
  return db
    .select({ id: seasons.id, name: seasons.name, competitionName: competitions.name })
    .from(seasons)
    .innerJoin(competitions, eq(competitions.id, seasons.competitionId))
    .where(
      and(
        eq(competitions.enabled, true),
        inArray(seasons.status, ["upcoming", "active"]),
        sql`exists (select 1 from app.matches m where m.season_id = app.seasons.id and m.kickoff_at > now())`,
      ),
    )
    .orderBy(asc(seasons.id));
}

/** Vista previa de una invitación (sin unirse). */
export async function findPoolByCode(codeOrToken: string, userId: string) {
  const code = normalizeJoinCode(codeOrToken);
  const [row] = await db
    .select({
      id: pools.id,
      name: pools.name,
      mode: pools.mode,
      seasonName: seasons.name,
      competitionName: competitions.name,
      owner: profiles.nickname,
      members: sql<number>`(select count(*)::int from app.pool_members x where x.pool_id = app.pools.id)`,
      isMember: sql<boolean>`exists (select 1 from app.pool_members x where x.pool_id = app.pools.id and x.user_id = ${userId}::uuid)`,
    })
    .from(pools)
    .innerJoin(seasons, eq(seasons.id, pools.seasonId))
        .innerJoin(competitions, eq(competitions.id, seasons.competitionId))
    .leftJoin(profiles, eq(profiles.id, pools.ownerId))
    .where(code ? or(eq(pools.joinCode, code), eq(pools.inviteToken, codeOrToken)) : eq(pools.inviteToken, codeOrToken.trim()));
  return row ?? null;
}
