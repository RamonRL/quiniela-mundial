/**
 * Gestión de una quiniela por su dueño o admins: nombre, anuncio fijado,
 * departamentos, miembros. Cada función comprueba el rol y el plan en el
 * servidor (la UI solo esconde). Solo servidor.
 */
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { poolDepartments, poolLeaderboard, poolMembers, pools } from "@/lib/db/schema-v2";
import { getPoolForMember } from "./pools";
import { canUse, containsMoneyOrPrize, type Feature } from "./rules";
import { rebuildLeaderboards } from "./scoring";

export type AdminError = "forbidden" | "plan" | "invalid" | "money_or_prize" | "not_found";
type Result = { ok: true } | { ok: false; error: AdminError };

/** La quiniela si el usuario la administra (y, si se pide, si el plan incluye la función). */
type Managed = { pool: NonNullable<Awaited<ReturnType<typeof getPoolForMember>>> } | { error: "forbidden" | "plan" };
async function managed(userId: string, poolId: number, feature?: Feature): Promise<Managed> {
  const p = await getPoolForMember(userId, poolId);
  if (!p || (p.role !== "owner" && p.role !== "admin")) return { error: "forbidden" };
  if (feature && !canUse(p.tier, feature)) return { error: "plan" };
  return { pool: p };
}

const clean = (s: string) => s.trim().replace(/\s+/g, " ");

export async function renamePool(userId: string, poolId: number, name: string): Promise<Result> {
  const m = await managed(userId, poolId);
  if ("error" in m) return { ok: false, error: m.error };
  const n = clean(name);
  if (n.length < 3 || n.length > 60) return { ok: false, error: "invalid" };
  if (containsMoneyOrPrize(n)) return { ok: false, error: "money_or_prize" };
  await db.update(pools).set({ name: n }).where(eq(pools.id, poolId));
  return { ok: true };
}

export async function setAnnouncement(userId: string, poolId: number, text: string): Promise<Result> {
  const m = await managed(userId, poolId, "announcement");
  if ("error" in m) return { ok: false, error: m.error };
  const t = text.trim();
  if (t.length > 280) return { ok: false, error: "invalid" };
  if (containsMoneyOrPrize(t)) return { ok: false, error: "money_or_prize" };
  await db.update(pools).set({ announcement: t || null }).where(eq(pools.id, poolId));
  return { ok: true };
}

export async function addDepartment(userId: string, poolId: number, name: string): Promise<Result> {
  const m = await managed(userId, poolId, "departments");
  if ("error" in m) return { ok: false, error: m.error };
  const n = clean(name);
  if (n.length < 2 || n.length > 40) return { ok: false, error: "invalid" };
  if (containsMoneyOrPrize(n)) return { ok: false, error: "money_or_prize" };
  await db.insert(poolDepartments).values({ poolId, name: n }).onConflictDoNothing();
  return { ok: true };
}

export async function deleteDepartment(userId: string, poolId: number, departmentId: number): Promise<Result> {
  const m = await managed(userId, poolId, "departments");
  if ("error" in m) return { ok: false, error: m.error };
  // Los miembros quedan "sin departamento" (FK on delete set null).
  await db.delete(poolDepartments).where(and(eq(poolDepartments.id, departmentId), eq(poolDepartments.poolId, poolId)));
  return { ok: true };
}

export async function assignDepartment(userId: string, poolId: number, memberId: string, departmentId: number | null): Promise<Result> {
  const m = await managed(userId, poolId, "departments");
  if ("error" in m) return { ok: false, error: m.error };
  if (departmentId != null) {
    const [d] = await db.select({ id: poolDepartments.id }).from(poolDepartments).where(and(eq(poolDepartments.id, departmentId), eq(poolDepartments.poolId, poolId)));
    if (!d) return { ok: false, error: "not_found" };
  }
  await db.update(poolMembers).set({ departmentId }).where(and(eq(poolMembers.poolId, poolId), eq(poolMembers.userId, memberId)));
  return { ok: true };
}

/** Expulsar a un miembro (no al dueño). Sus pronósticos en esta quiniela se borran. */
export async function removeMember(userId: string, poolId: number, memberId: string): Promise<Result> {
  const m = await managed(userId, poolId);
  if ("error" in m) return { ok: false, error: m.error };
  if (memberId === m.pool.pool.ownerId) return { ok: false, error: "forbidden" };
  await db.transaction(async (tx) => {
    await tx.execute(sql`delete from app.predictions where pool_id = ${poolId} and user_id = ${memberId}::uuid`);
    await tx.execute(sql`delete from app.points_ledger where pool_id = ${poolId} and user_id = ${memberId}::uuid`);
    await tx.delete(poolMembers).where(and(eq(poolMembers.poolId, poolId), eq(poolMembers.userId, memberId)));
  });
  await rebuildLeaderboards([poolId]);
  return { ok: true };
}

export async function poolMembersForAdmin(poolId: number) {
  return db
    .select({ userId: poolMembers.userId, role: poolMembers.role, departmentId: poolMembers.departmentId, nickname: profiles.nickname, email: profiles.email })
    .from(poolMembers)
    .innerJoin(profiles, eq(profiles.id, poolMembers.userId))
    .where(eq(poolMembers.poolId, poolId))
    .orderBy(asc(profiles.nickname));
}

export function departmentsOf(poolId: number) {
  return db.select().from(poolDepartments).where(eq(poolDepartments.poolId, poolId)).orderBy(asc(poolDepartments.name));
}

/**
 * Ranking por departamentos: MEDIA de puntos de sus miembros activos (con al
 * menos un acierto o pronóstico puntuado), para que un departamento pequeño no
 * pierda solo por tamaño (mismo criterio que la v1).
 */
export function departmentRanking(poolId: number) {
  return db
    .select({
      departmentId: poolDepartments.id,
      name: poolDepartments.name,
      members: sql<number>`count(${poolMembers.userId})::int`,
      avg: sql<number>`coalesce(round(avg(${poolLeaderboard.points}) filter (where ${poolLeaderboard.hitCount} > 0), 1), 0)::float`,
    })
    .from(poolDepartments)
    .leftJoin(poolMembers, eq(poolMembers.departmentId, poolDepartments.id))
    .leftJoin(poolLeaderboard, and(eq(poolLeaderboard.poolId, poolMembers.poolId), eq(poolLeaderboard.userId, poolMembers.userId)))
    .where(eq(poolDepartments.poolId, poolId))
    .groupBy(poolDepartments.id)
    .orderBy(sql`4 desc`); // 4 = avg (Drizzle no aliasa los campos calculados)
}
