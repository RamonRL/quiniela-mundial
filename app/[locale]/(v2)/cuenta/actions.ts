"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { containsMoneyOrPrize } from "@/lib/v2/rules";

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
