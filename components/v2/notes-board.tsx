import { Section } from "@/components/v2/section";
import { latestNotes } from "@/lib/v2/notes";

/** Novedades de QuiniFut en la portada de la quiniela (nada si no hay). */
export async function NotesBoard() {
  const notes = await latestNotes();
  if (!notes.length) return null;
  const fmt = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long" });
  return (
    <Section title="Novedades">
      <ul className="grid gap-x-8 sm:grid-cols-2">
        {notes.map((n) => (
          <li key={n.id} className="grid content-start gap-1 border-t border-[var(--color-border)] py-4">
            <p className="flex items-baseline justify-between gap-3">
              <b>{n.title}</b>
              {n.publishedAt && <time className="shrink-0 text-xs text-[var(--color-muted-foreground)]">{fmt.format(new Date(n.publishedAt))}</time>}
            </p>
            <p className="whitespace-pre-line text-pretty text-sm text-[var(--color-muted-foreground)]">{n.body}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
