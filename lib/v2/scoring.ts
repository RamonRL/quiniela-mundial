/**
 * Persistencia de la puntuación v2. Se llama UNA vez por partido que finaliza
 * (o se corrige), nunca por usuario conectado. Ver ADR-001 §3.3.
 */
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { matches, pointsLedger, pools, predictions } from "@/lib/db/schema-v2";
import { ledgerRows } from "@/lib/scoring/quiniela";
import { invalidatePools } from "./pool-cache";

/** Recalcula el ledger del partido y el ranking de las quinielas afectadas. Idempotente. */
export async function rescoreMatch(matchId: number): Promise<{ rows: number; pools: number }> {
  const [m] = await db.select().from(matches).where(eq(matches.id, matchId));
  if (!m) return { rows: 0, pools: 0 };

  const finished = m.status === "finished" && m.homeScore != null && m.awayScore != null;
  const preds = finished
    ? await db
        .select({
          poolId: predictions.poolId,
          userId: predictions.userId,
          mode: pools.mode,
          homeScore: predictions.homeScore,
          awayScore: predictions.awayScore,
          outcome: predictions.outcome,
        })
        .from(predictions)
        .innerJoin(pools, eq(pools.id, predictions.poolId))
        .where(eq(predictions.matchId, matchId))
    : [];
  const rows = finished ? ledgerRows(matchId, { home: m.homeScore!, away: m.awayScore! }, preds) : [];

  const affected = await db.transaction(async (tx) => {
    const old = await tx
      .delete(pointsLedger)
      .where(eq(pointsLedger.matchId, matchId))
      .returning({ poolId: pointsLedger.poolId });
    for (let i = 0; i < rows.length; i += 1000) await tx.insert(pointsLedger).values(rows.slice(i, i + 1000));
    return [...new Set([...old.map((r) => r.poolId), ...rows.map((r) => r.poolId)])];
  });

  await rebuildLeaderboards(affected);
  return { rows: rows.length, pools: affected.length };
}

/** Ranking materializado de las quinielas dadas, en una sola sentencia set-based. */
export async function rebuildLeaderboards(poolIds: number[]) {
  if (!poolIds.length) return;
  // Ids enteros validados → literal de array seguro.
  const ids = sql.raw(`ARRAY[${poolIds.map((n) => Math.trunc(Number(n))).join(",")}]::int[]`);
  await db.execute(sql`
    with totals as (
      select pm.pool_id, pm.user_id,
             coalesce(sum(l.points), 0)::int as points,
             (count(*) filter (where l.exact))::int as exact_count,
             count(l.match_id)::int as hit_count
      from app.pool_members pm
      left join app.points_ledger l on l.pool_id = pm.pool_id and l.user_id = pm.user_id
      where pm.pool_id = any(${ids})
      group by pm.pool_id, pm.user_id
    )
    insert into app.pool_leaderboard (pool_id, user_id, points, exact_count, hit_count, rank, updated_at)
    select pool_id, user_id, points, exact_count, hit_count,
           rank() over (partition by pool_id order by points desc, exact_count desc), now()
    from totals
    on conflict (pool_id, user_id) do update
      set points = excluded.points, exact_count = excluded.exact_count,
          hit_count = excluded.hit_count, rank = excluded.rank, updated_at = now(),
          -- Flechas ▲▼: el puesto anterior solo cambia cuando cambia el puesto.
          prev_rank = case when app.pool_leaderboard.rank <> excluded.rank then app.pool_leaderboard.rank
                           else app.pool_leaderboard.prev_rank end
  `);
  // Quien ya no es miembro sale del ranking.
  await db.execute(sql`
    delete from app.pool_leaderboard lb
    where lb.pool_id = any(${ids})
      and not exists (select 1 from app.pool_members pm where pm.pool_id = lb.pool_id and pm.user_id = lb.user_id)
  `);
  invalidatePools(poolIds);
}

