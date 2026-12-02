"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { containsMoneyOrPrize } from "@/lib/v2/rules";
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

export type DeleteState = { error?: string };

/** Elimina la cuenta. Irreversible: exige escribir ELIMINAR. */
export async function deleteAccountAction(_: DeleteState, form: FormData): Promise<DeleteState> {
  const me = await requireUser();
  if (String(form.get("confirm") ?? "").trim().toUpperCase() !== "ELIMINAR") return { error: "Escribe ELIMINAR para confirmar." };
  await deleteAccount(me.id);
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut().catch(() => {});
  redirect("/?cuenta=eliminada");
}
