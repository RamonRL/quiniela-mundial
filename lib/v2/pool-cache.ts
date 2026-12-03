/**
 * Caché compartida por quiniela (ranking, actividad): igual para todos sus
 * miembros, así que N miembros navegando = 1 consulta cada 30 s por quiniela
 * en vez de N. Se invalida al recalcular el ranking y al entrar alguien.
 */
import { revalidateTag, unstable_cache } from "next/cache";

export const poolTag = (poolId: number) => `pool:${poolId}`;

export function cachedPerPool<T>(name: string, poolId: number, load: () => Promise<T>): Promise<T> {
  return unstable_cache(load, [`v2-${name}`, String(poolId)], { revalidate: 30, tags: [poolTag(poolId)] })();
}

/** Fuera de Next (scripts, sync local) no hay caché que invalidar: se ignora. */
export function invalidatePools(poolIds: number[]) {
  for (const id of poolIds) {
    try {
      revalidateTag(poolTag(id));
    } catch {
      // sin contexto de Next
    }
  }
}
