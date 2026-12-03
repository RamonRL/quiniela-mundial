import { Bug, Megaphone, Sparkles, Wrench } from "lucide-react";
import { latestNotes } from "@/lib/v2/notes";
import { cn } from "@/lib/utils";

const META = {
  feature: { label: "Nuevo", icon: Sparkles, cls: "border-[var(--color-arena)]/50 text-[var(--color-arena)]" },
  improvement: { label: "Mejora", icon: Wrench, cls: "border-[var(--color-pitch)]/50 text-[var(--color-pitch)]" },
  fix: { label: "Arreglo", icon: Bug, cls: "border-[var(--color-success)]/50 text-[var(--color-success)]" },
  note: { label: "Aviso", icon: Megaphone, cls: "border-[var(--color-border-strong)] text-[var(--color-muted-foreground)]" },
} as const;

/** Novedades de QuiniFut en la portada de la quiniela (nada si no hay). */
export async function NotesBoard() {
  const notes = await latestNotes();
  if (!notes.length) return null;
  const fmt = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short" });
  return (
    <section className="grid gap-3">
      <div className="flex items-center gap-3">
        <span className="h-px w-6 bg-[var(--color-arena)]" />
        <h2 className="font-mono text-[0.6rem] uppercase tracking-[0.32em] text-[var(--color-muted-foreground)]">Novedades de QuiniFut</h2>
        <span className="h-px flex-1 bg-[var(--color-border)]" />
      </div>
      <ul className="grid gap-2 sm:grid-cols-3">
        {notes.map((n) => {
          const m = META[n.type as keyof typeof META] ?? META.note;
          return (
            <li key={n.id} className="grid content-start gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className={cn("inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[0.55rem] uppercase tracking-[0.16em]", m.cls)}>
                  <m.icon className="size-3" /> {m.label}
                </span>
                {n.publishedAt && <time className="font-mono text-[0.55rem] uppercase text-[var(--color-muted-foreground)]">{fmt.format(new Date(n.publishedAt))}</time>}
              </div>
              <p className="font-display text-lg leading-tight tracking-tight">{n.title}</p>
              <p className="whitespace-pre-line text-sm text-[var(--color-muted-foreground)]">{n.body}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
