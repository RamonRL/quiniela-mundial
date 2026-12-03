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
import { canUse, containsMoneyOrPrize, sniffImage, type Feature } from "./rules";
import { deleteImage, uploadImage } from "@/lib/storage";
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

export async function addDepartment(userId: string, poolId: number, name: string, emoji = "", color = ""): Promise<Result> {
  const m = await managed(userId, poolId, "departments");
  if ("error" in m) return { ok: false, error: m.error };
  const n = clean(name);
  if (n.length < 2 || n.length > 40) return { ok: false, error: "invalid" };
  if (containsMoneyOrPrize(n)) return { ok: false, error: "money_or_prize" };
  // Emoji: hasta 2 grafemas sin letras ni números; color: #rrggbb.
  const e = [...new Intl.Segmenter().segment(emoji.trim())].length <= 2 && !/[\p{L}\p{N}]/u.test(emoji) ? emoji.trim() || null : null;
  const c = /^#[0-9a-f]{6}$/i.test(color) ? color : null;
  await db.insert(poolDepartments).values({ poolId, name: n, emoji: e, color: c }).onConflictDoNothing();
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
    .select({ userId: poolMembers.userId, role: poolMembers.role, departmentId: poolMembers.departmentId, nickname: profiles.nickname, email: profiles.email, avatarUrl: profiles.avatarUrl })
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
      // Después de avg: el orden es por posición.
      emoji: poolDepartments.emoji,
      color: poolDepartments.color,
    })
    .from(poolDepartments)
    .leftJoin(poolMembers, eq(poolMembers.departmentId, poolDepartments.id))
    .leftJoin(poolLeaderboard, and(eq(poolLeaderboard.poolId, poolMembers.poolId), eq(poolLeaderboard.userId, poolMembers.userId)))
    .where(eq(poolDepartments.poolId, poolId))
    .groupBy(poolDepartments.id)
    .orderBy(sql`4 desc`); // 4 = avg (Drizzle no aliasa los campos calculados)
}

const MAX_LOGO_BYTES = 1024 * 1024;

/** Logo de empresa (Pase 100): sustituye el logo de QuiniFut para los miembros. */
export async function setBrandLogo(userId: string, poolId: number, file: File | null, variant: "dark" | "light" = "dark"): Promise<Result> {
  const m = await managed(userId, poolId, "branding");
  if ("error" in m) return { ok: false, error: m.error };
  const suffix = variant === "light" ? "-brand-light" : "-brand";
  const column = variant === "light" ? "brandLogoLightUrl" : "brandLogoUrl";
  if (!file) {
    await db.update(pools).set({ [column]: null }).where(eq(pools.id, poolId));
    for (const ext of ["png", "jpeg", "webp"]) await deleteImage({ kind: "pool", path: `${poolId}${suffix}.${ext}` }).catch(() => {});
    return { ok: true };
  }
  if (file.size === 0 || file.size > MAX_LOGO_BYTES) return { ok: false, error: "invalid" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return { ok: false, error: "invalid" };
  const url = await uploadImage({ kind: "pool", path: `${poolId}${suffix}.${kind}`, file: new File([bytes], `brand.${kind}`, { type: `image/${kind}` }) });
  // URL versionada: el path no cambia al re-subir; sin esto CDN y navegador servirían la anterior.
  await db.update(pools).set({ [column]: `${url}?v=${Date.now()}` }).where(eq(pools.id, poolId));
  return { ok: true };
}
