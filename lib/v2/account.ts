/**
 * Eliminación de cuenta (Términos §11, Aviso de privacidad §6; requisito de
 * App Store y Google Play). Solo servidor.
 */
import { and, asc, eq, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { poolMembers, pools } from "@/lib/db/schema-v2";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { rebuildLeaderboards } from "./scoring";

export async function deleteAccount(userId: string): Promise<void> {
  const affectedPools = await db.transaction(async (tx) => {
    const memberOf = await tx.select({ poolId: poolMembers.poolId }).from(poolMembers).where(eq(poolMembers.userId, userId));
    const owned = await tx.select({ id: pools.id }).from(pools).where(eq(pools.ownerId, userId));

    for (const { id } of owned) {
      // Sucesor: primero un admin, si no el miembro más antiguo.
      const [next] = await tx
        .select({ userId: poolMembers.userId })
        .from(poolMembers)
        .where(and(eq(poolMembers.poolId, id), ne(poolMembers.userId, userId)))
        .orderBy(sql`case when ${poolMembers.role} = 'admin' then 0 else 1 end`, asc(poolMembers.joinedAt))
        .limit(1);
      if (!next) {
        await tx.delete(pools).where(eq(pools.id, id));
        continue;
      }
      await tx.update(pools).set({ ownerId: next.userId }).where(eq(pools.id, id));
      await tx.update(poolMembers).set({ role: "owner" }).where(and(eq(poolMembers.poolId, id), eq(poolMembers.userId, next.userId)));
    }

    // En cascada: membresías, pronósticos, ledger y ranking del usuario
    // (y sus datos del Mundial). Los entitlements quedan con user_id null.
    await tx.delete(profiles).where(eq(profiles.id, userId));
    return memberOf.map((m) => m.poolId);
  });

  const stillThere = affectedPools.length
    ? (await db.select({ id: pools.id }).from(pools)).map((p) => p.id).filter((id) => affectedPools.includes(id))
    : [];
  await rebuildLeaderboards(stillThere);

  const admin = createSupabaseServiceClient();
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw new Error(`No se pudo borrar el usuario de Auth: ${error.message}`);
}
