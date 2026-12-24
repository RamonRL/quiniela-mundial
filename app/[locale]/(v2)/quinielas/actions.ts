"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/guards";
import { rateLimit } from "@/lib/ratelimit";
import { escapeHTML } from "@/lib/telegram/notify";
import { notifyV2After } from "@/lib/telegram/events";
import { createPool, findPoolByCode, joinPool, type PoolError } from "@/lib/v2/pools";
import { myPicks, savePicks } from "@/lib/v2/predictions";

export type ActionState = { error?: string; message?: string };

const ERRORS: Record<PoolError | "rate_limited", string> = {
  invalid_name: "El nombre debe tener entre 3 y 60 caracteres.",
  money_or_prize: "QuiniFut no permite premios ni dinero en las quinielas. Cambia el nombre.",
  season_closed: "Ese torneo ya no admite quinielas nuevas.",
  not_found: "No encontramos ninguna quiniela con ese código.",
  full: "La quiniela está llena. Pide a quien la creó que amplíe el plan.",
  rate_limited: "Demasiados intentos. Espera un momento.",
};

export type PoolPreview = NonNullable<Awaited<ReturnType<typeof findPoolByCode>>>;

export async function createPoolAction(input: { name: string; seasonId: number; mode: string; deadlineMode: string }): Promise<{ poolId: number; code: string } | { error: string; field?: "name" }> {
  const me = await requireUser();
  if (!(await rateLimit(`v2:create:${me.id}`, 10, 3600_000)).ok) return { error: ERRORS.rate_limited };
  const name = String(input.name ?? "").trim();
  const mode = input.mode === "solo_ganador" ? "solo_ganador" : "marcador";
  const r = await createPool(me.id, { name, seasonId: Number(input.seasonId), mode, deadlineMode: input.deadlineMode === "per_round" ? "per_round" : "per_match" });
  if (!r.ok) return { error: ERRORS[r.error], field: r.error === "invalid_name" || r.error === "money_or_prize" ? "name" : undefined };
  notifyV2After("league.new", [
    "🏆 <b>QuiniFut · quiniela nueva</b>",
    `<b>${escapeHTML(name)}</b> · #${r.poolId} · ${mode}`,
    `👤 <code>${escapeHTML(me.email ?? me.id)}</code>`,
  ]);
  // Refresca el menú (pestañas y selector) con la quiniela nueva.
  revalidatePath("/quinielas");
  return { poolId: r.poolId, code: r.joinCode };
}

// Mismo contador para mirar y para entrar: limita la fuerza bruta de códigos.
const joinLimit = async (userId: string) => (await rateLimit(`v2:join:${userId}`, 20, 3600_000)).ok;

export async function previewPoolAction(code: string): Promise<{ pool: PoolPreview } | { error: string }> {
  const me = await requireUser();
  if (!(await joinLimit(me.id))) return { error: ERRORS.rate_limited };
  const pool = await findPoolByCode(String(code), me.id);
  return pool ? { pool } : { error: ERRORS.not_found };
}

export async function joinPoolAction(code: string): Promise<{ poolId: number } | { error: string }> {
  const me = await requireUser();
  if (!(await joinLimit(me.id))) return { error: ERRORS.rate_limited };
  const r = await joinPool(me.id, String(code));
  return r.ok ? { poolId: r.poolId } : { error: ERRORS[r.error] };
}

/** Copia mis pronósticos de otra quiniela (mismo modo) a esta; solo partidos abiertos y sin pronóstico aquí. */
export async function importPicksAction(poolId: number, fromPoolId: number, matchIds: number[]): Promise<ActionState> {
  const me = await requireUser();
  if (!(await rateLimit(`v2:picks:${me.id}`, 60, 60_000)).ok) return { error: ERRORS.rate_limited };
  const [src, mine] = await Promise.all([myPicks(fromPoolId, me.id, matchIds.slice(0, 50)), myPicks(poolId, me.id, matchIds.slice(0, 50))]);
  const have = new Set(mine.map((p) => p.matchId));
  const picks = src
    .filter((p) => !have.has(p.matchId))
    .map((p) => (p.outcome ? { matchId: p.matchId, outcome: p.outcome as "H" | "D" | "A" } : { matchId: p.matchId, home: p.homeScore ?? 0, away: p.awayScore ?? 0 }));
  if (!picks.length) return { error: "No hay pronósticos que copiar." };
  const r = await savePicks(poolId, me.id, picks);
  revalidatePath(`/quinielas/${poolId}`);
  return r.saved ? { message: `Copiados ${r.saved} pronósticos.` } : { error: "Esos partidos ya están cerrados." };
}
