/**
 * "Novedades": notas de cambios para los usuarios (tabla patch_notes de la v1).
 * Solo las publicadas desde el lanzamiento de QuiniFut: las del Mundial no.
 */
import { and, desc, eq, gte, isNotNull } from "drizzle-orm";
import { revalidateTag, unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { patchNotes } from "@/lib/db/schema";

const SINCE = new Date("2026-12-01T00:00:00Z");
const TAG = "v2-notes";
export const NOTE_TYPES = ["feature", "improvement", "fix", "note"] as const;
export type NoteType = (typeof NOTE_TYPES)[number];

/** Últimas publicadas (caché compartida de 5 min; se invalida al editar). */
export const latestNotes = unstable_cache(
  () =>
    db
      .select({ id: patchNotes.id, type: patchNotes.type, title: patchNotes.title, body: patchNotes.body, publishedAt: patchNotes.publishedAt })
      .from(patchNotes)
      .where(and(isNotNull(patchNotes.publishedAt), gte(patchNotes.publishedAt, SINCE)))
      .orderBy(desc(patchNotes.publishedAt))
      .limit(3),
  ["v2-notes"],
  { revalidate: 300, tags: [TAG] },
);

export function allNotes() {
  return db.select().from(patchNotes).where(gte(patchNotes.createdAt, SINCE)).orderBy(desc(patchNotes.createdAt)).limit(50);
}

export async function createNote(type: NoteType, title: string, body: string, publish: boolean) {
  await db.insert(patchNotes).values({ type, title, body, publishedAt: publish ? new Date() : null });
  revalidateTag(TAG);
}

export async function setNotePublished(id: number, publish: boolean) {
  await db.update(patchNotes).set({ publishedAt: publish ? new Date() : null, updatedAt: new Date() }).where(eq(patchNotes.id, id));
  revalidateTag(TAG);
}

export async function deleteNote(id: number) {
  await db.delete(patchNotes).where(eq(patchNotes.id, id));
  revalidateTag(TAG);
}
