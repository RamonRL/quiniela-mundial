"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { rateLimit } from "@/lib/ratelimit";
import { deleteImage, uploadImage } from "@/lib/storage";
import { containsMoneyOrPrize, sniffImage } from "@/lib/v2/rules";
import { deleteAccount } from "@/lib/v2/account";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type NicknameState = { error?: string; ok?: boolean };

export async function saveNicknameAction(_: NicknameState, form: FormData): Promise<NicknameState> {
  const me = await requireUser();
  const nickname = String(form.get("nickname") ?? "").trim().replace(/\s+/g, " ");
  if (nickname.length < 2 || nickname.length > 24) return { error: "Entre 2 y 24 caracteres." };
  if (containsMoneyOrPrize(nickname)) return { error: "Elige otro apodo." };
  await db.update(profiles).set({ nickname }).where(eq(profiles.id, me.id));
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Ruta del avatar dentro del bucket, o null si no es nuestro. */
const avatarPath = (url: string | null) => url?.split("/object/public/avatars/")[1]?.split("?")[0] ?? null;

export type DeleteState = { error?: string };

/** Elimina la cuenta. Irreversible: exige escribir ELIMINAR. */
export async function deleteAccountAction(_: DeleteState, form: FormData): Promise<DeleteState> {
  const me = await requireUser();
  if (String(form.get("confirm") ?? "").trim().toUpperCase() !== "ELIMINAR") return { error: "Escribe ELIMINAR para confirmar." };
  await deleteAccount(me.id);
  const avatar = avatarPath(me.avatarUrl);
  if (avatar) await deleteImage({ kind: "avatar", path: avatar }).catch(() => {});
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut().catch(() => {});
  redirect("/?cuenta=eliminada");
}

/** Foto de perfil ya recortada en cliente (JPEG ~800 px). Ruta única por subida para no servir caché vieja. */
export async function uploadAvatarAction(form: FormData): Promise<{ ok: boolean; error?: string; avatarUrl?: string }> {
  const me = await requireUser();
  const file = form.get("avatar");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Falta la imagen." };
  if (file.size > 2 * 1024 * 1024) return { ok: false, error: "La imagen es demasiado grande." };
  if (!sniffImage(new Uint8Array(await file.slice(0, 16).arrayBuffer()))) return { ok: false, error: "Formato no admitido." };
  if (!(await rateLimit(`avatar:${me.id}`, 5, 60_000)).ok) return { ok: false, error: "Demasiados intentos. Espera un momento." };
  const prev = avatarPath(me.avatarUrl);
  const path = `${me.id}/${crypto.randomUUID()}.jpg`;
  const url = await uploadImage({ kind: "avatar", path, file });
  await db.update(profiles).set({ avatarUrl: url }).where(eq(profiles.id, me.id));
  if (prev && prev !== path) await deleteImage({ kind: "avatar", path: prev }).catch(() => {});
  revalidatePath("/", "layout");
  return { ok: true, avatarUrl: url };
}

export async function removeAvatarAction(): Promise<void> {
  const me = await requireUser();
  const prev = avatarPath(me.avatarUrl);
  await db.update(profiles).set({ avatarUrl: null }).where(eq(profiles.id, me.id));
  if (prev) await deleteImage({ kind: "avatar", path: prev }).catch(() => {});
  revalidatePath("/", "layout");
}

/** Zona horaria de los horarios ("" = la de cada liga). Se valida contra Intl. */
export async function saveTimezoneAction(tz: string): Promise<{ ok: boolean }> {
  const me = await requireUser();
  const value = tz.trim() || null;
  if (value) {
    try {
      new Intl.DateTimeFormat("es-MX", { timeZone: value });
    } catch {
      return { ok: false };
    }
  }
  await db.update(profiles).set({ timezone: value }).where(eq(profiles.id, me.id));
  revalidatePath("/", "layout");
  return { ok: true };
}
