"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/guards";
import {
  addDepartment,
  assignDepartment,
  deleteDepartment,
  removeMember,
  renamePool,
  setAnnouncement,
  setBrandLogo,
  type AdminError,
} from "@/lib/v2/pool-admin";

export type SettingsState = { error?: string; ok?: boolean };

const MSG: Record<AdminError, string> = {
  forbidden: "Solo quien administra la quiniela puede hacer esto.",
  plan: "Tu plan no incluye esta función. Amplía la quiniela para usarla.",
  invalid: "Revisa el dato: longitud no válida o imagen no admitida (PNG, JPG o WebP de hasta 1 MB).",
  money_or_prize: "QuiniFut no permite premios ni dinero en las quinielas.",
  not_found: "No encontrado.",
};

async function run(poolId: number, fn: (userId: string) => Promise<{ ok: true } | { ok: false; error: AdminError }>): Promise<SettingsState> {
  const me = await requireUser();
  const r = await fn(me.id);
  if (!r.ok) return { error: MSG[r.error] };
  revalidatePath(`/quinielas/${poolId}`, "layout");
  return { ok: true };
}

const n = (f: FormData, k: string) => Number(f.get(k));
const s = (f: FormData, k: string) => String(f.get(k) ?? "");

export const renameAction = async (_: SettingsState, f: FormData) => run(n(f, "poolId"), (u) => renamePool(u, n(f, "poolId"), s(f, "name")));
export const announcementAction = async (_: SettingsState, f: FormData) =>
  run(n(f, "poolId"), (u) => setAnnouncement(u, n(f, "poolId"), s(f, "announcement")));
export const addDepartmentAction = async (_: SettingsState, f: FormData) => run(n(f, "poolId"), (u) => addDepartment(u, n(f, "poolId"), s(f, "name"), s(f, "emoji"), s(f, "color")));
export const deleteDepartmentAction = async (_: SettingsState, f: FormData) =>
  run(n(f, "poolId"), (u) => deleteDepartment(u, n(f, "poolId"), n(f, "departmentId")));
export const assignDepartmentAction = async (_: SettingsState, f: FormData) =>
  run(n(f, "poolId"), (u) => assignDepartment(u, n(f, "poolId"), s(f, "memberId"), f.get("departmentId") ? n(f, "departmentId") : null));
export const removeMemberAction = async (_: SettingsState, f: FormData) => run(n(f, "poolId"), (u) => removeMember(u, n(f, "poolId"), s(f, "memberId")));
export const brandLogoAction = async (_: SettingsState, f: FormData) => {
  const file = f.get("logo");
  const remove = f.get("remove") === "1";
  const variant = f.get("variant") === "light" ? "light" : "dark";
  return run(n(f, "poolId"), (u) => setBrandLogo(u, n(f, "poolId"), remove ? null : file instanceof File && file.size > 0 ? file : new File([], ""), variant));
};
