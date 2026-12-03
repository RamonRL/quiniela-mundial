"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAdminAction } from "@/lib/admin/audit";
import { requireAdmin } from "@/lib/auth/guards";
import { setTelegramNotificationSettings } from "@/lib/telegram/settings";
import { TELEGRAM_EVENTS, type TelegramEventKey } from "@/lib/telegram/event-keys";
import { grantManualTier, releaseToAuto, setManualResult } from "@/lib/v2/admin";
import {
  adminDeleteMessage,
  adminDeletePool,
  adminDeleteUser,
  adminRenamePool,
  recordSyncRun,
  revokeEntitlement,
  setBanned,
  setCompetitionEnabled,
} from "@/lib/v2/ops";
import { publishLive, syncLive } from "@/lib/v2/sync";
import { currentSeason } from "@/lib/v2/public";
import { db } from "@/lib/db";
import { competitions } from "@/lib/db/schema-v2";
import { eq } from "drizzle-orm";
import type { Tier } from "@/lib/v2/rules";
import { createNote, deleteNote, NOTE_TYPES, setNotePublished, type NoteType } from "@/lib/v2/notes";

const TIERS: Tier[] = ["team-20", "team-50", "team-100", "team-250", "enterprise"];
const num = (v: FormDataEntryValue | null) => Number(v);
const audit = (adminId: string, action: string, payload: unknown) => logAdminAction({ adminId, action, payload });

export async function manualResultAction(form: FormData) {
  const me = await requireAdmin();
  const matchId = num(form.get("matchId"));
  const home = num(form.get("home"));
  const away = num(form.get("away"));
  const ok = (n: number) => Number.isInteger(n) && n >= 0 && n <= 30;
  if (!Number.isInteger(matchId) || !ok(home) || !ok(away)) return;
  const finished = form.get("finished") === "on";
  const r = await setManualResult(matchId, home, away, finished);
  await audit(me.id, "v2.match.manual_result", { matchId, home, away, finished, rescored: r });
  revalidatePath("/gestion/sync");
}

export async function releaseAction(form: FormData) {
  const me = await requireAdmin();
  const matchId = num(form.get("matchId"));
  if (!Number.isInteger(matchId)) return;
  await releaseToAuto(matchId);
  await audit(me.id, "v2.match.release_auto", { matchId });
  revalidatePath("/gestion/sync");
}

/** Fuerza una pasada del sync ahora mismo (misma ruta que el cron). */
export async function forceSyncAction() {
  const me = await requireAdmin();
  const t0 = Date.now();
  try {
    const report = await syncLive();
    await recordSyncRun({ ok: true, durationMs: Date.now() - t0, report });
    await audit(me.id, "v2.sync.force", report);
  } catch (e) {
    await recordSyncRun({ ok: false, durationMs: Date.now() - t0, error: e instanceof Error ? e.message : String(e) });
  }
  revalidatePath("/gestion", "layout");
}

/** Republica live.json de las temporadas vigentes (p. ej. tras purgar la CDN). */
export async function republishAction() {
  const me = await requireAdmin();
  const comps = await db.select({ id: competitions.id }).from(competitions).where(eq(competitions.enabled, true));
  for (const c of comps) {
    const s = await currentSeason(c.id);
    if (s) await publishLive(s.id);
  }
  await audit(me.id, "v2.live.republish", { competitions: comps.length });
  revalidatePath("/gestion/sync");
}

export async function toggleCompetitionAction(form: FormData) {
  const me = await requireAdmin();
  const id = num(form.get("id"));
  const enabled = form.get("enabled") === "1";
  if (!Number.isInteger(id)) return;
  await setCompetitionEnabled(id, enabled);
  await audit(me.id, "v2.competition.enabled", { id, enabled });
  revalidatePath("/gestion/competiciones");
}

export async function grantTierAction(form: FormData) {
  const me = await requireAdmin();
  const poolId = num(form.get("poolId"));
  const tier = String(form.get("tier")) as Tier;
  const reference = String(form.get("reference") ?? "").trim();
  if (!Number.isInteger(poolId) || !TIERS.includes(tier) || reference.length < 3) return;
  await grantManualTier(poolId, tier, reference);
  await audit(me.id, "v2.pool.grant_tier", { poolId, tier, reference });
  revalidatePath(`/gestion/quinielas/${poolId}`);
}

export async function revokeTierAction(form: FormData) {
  const me = await requireAdmin();
  const id = num(form.get("entitlementId"));
  const poolId = num(form.get("poolId"));
  if (!Number.isInteger(id)) return;
  await revokeEntitlement(id);
  await audit(me.id, "v2.pool.revoke_tier", { id, poolId });
  revalidatePath(`/gestion/quinielas/${poolId}`);
}

export async function renamePoolAction(form: FormData) {
  const me = await requireAdmin();
  const poolId = num(form.get("poolId"));
  const name = String(form.get("name") ?? "");
  if (!Number.isInteger(poolId) || !(await adminRenamePool(poolId, name))) return;
  await audit(me.id, "v2.pool.rename", { poolId, name });
  revalidatePath(`/gestion/quinielas/${poolId}`);
}

/** Borrado irreversible: exige escribir el id de la quiniela. */
export async function deletePoolAction(form: FormData) {
  const me = await requireAdmin();
  const poolId = num(form.get("poolId"));
  if (!Number.isInteger(poolId) || String(form.get("confirm")) !== String(poolId)) return;
  await adminDeletePool(poolId);
  await audit(me.id, "v2.pool.delete", { poolId });
  redirect("/gestion/quinielas");
}

export async function banAction(form: FormData) {
  const me = await requireAdmin();
  const userId = String(form.get("userId"));
  const banned = form.get("banned") === "1";
  if (userId === me.id) return;
  await setBanned(userId, banned);
  await audit(me.id, banned ? "v2.user.ban" : "v2.user.unban", { userId });
  revalidatePath("/gestion", "layout");
}

/** Borrado irreversible de cuenta: exige escribir BORRAR. */
export async function deleteUserAction(form: FormData) {
  const me = await requireAdmin();
  const userId = String(form.get("userId"));
  if (userId === me.id || String(form.get("confirm")).trim().toUpperCase() !== "BORRAR") return;
  await adminDeleteUser(userId);
  await audit(me.id, "v2.user.delete", { userId });
  revalidatePath("/gestion/usuarios");
}

export async function deleteMessageAction(form: FormData) {
  const me = await requireAdmin();
  const id = num(form.get("id"));
  if (!Number.isInteger(id)) return;
  await adminDeleteMessage(id, me.id);
  await audit(me.id, "v2.chat.delete", { id });
  revalidatePath("/gestion/chat");
}

export async function notificationsAction(form: FormData) {
  const me = await requireAdmin();
  const settings = Object.fromEntries(TELEGRAM_EVENTS.map((e) => [e.key, form.get(e.key) === "on"])) as Record<TelegramEventKey, boolean>;
  await setTelegramNotificationSettings(settings);
  await audit(me.id, "v2.notifications.update", settings);
  revalidatePath("/gestion/sistema");
}

export async function createNoteAction(form: FormData) {
  const me = await requireAdmin();
  const type = String(form.get("type")) as NoteType;
  const title = String(form.get("title") ?? "").trim().slice(0, 80);
  const body = String(form.get("body") ?? "").trim().slice(0, 600);
  if (!NOTE_TYPES.includes(type) || title.length < 3 || body.length < 3) return;
  await createNote(type, title, body, form.get("publish") === "on");
  await audit(me.id, "v2.note.create", { type, title });
  revalidatePath("/gestion/novedades");
}

export async function publishNoteAction(form: FormData) {
  const me = await requireAdmin();
  const id = num(form.get("id"));
  if (!Number.isInteger(id)) return;
  const publish = form.get("publish") === "1";
  await setNotePublished(id, publish);
  await audit(me.id, publish ? "v2.note.publish" : "v2.note.unpublish", { id });
  revalidatePath("/gestion/novedades");
}

export async function deleteNoteAction(form: FormData) {
  const me = await requireAdmin();
  const id = num(form.get("id"));
  if (!Number.isInteger(id)) return;
  await deleteNote(id);
  await audit(me.id, "v2.note.delete", { id });
  revalidatePath("/gestion/novedades");
}
