import { allNotes, NOTE_TYPES } from "@/lib/v2/notes";
import { createNoteAction, deleteNoteAction, publishNoteAction } from "../actions";
import { Card, ago, btn, btnDanger, btnPrimary, input } from "../ui";

export const dynamic = "force-dynamic";

export default async function NotesAdmin() {
  const notes = await allNotes();
  return (
    <>
      <Card title="Nueva novedad">
        <form action={createNoteAction} className="grid gap-2">
          <div className="flex flex-wrap gap-2">
            <select name="type" className={input}>
              {NOTE_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <input name="title" required maxLength={80} placeholder="Título" className={`${input} min-w-0 flex-1`} />
          </div>
          <textarea name="body" required maxLength={600} rows={3} placeholder="Qué cambia para los usuarios" className={`${input} h-auto py-2`} />
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" name="publish" defaultChecked /> Publicar ya
          </label>
          <button className={`${btnPrimary} justify-self-start`}>Guardar</button>
        </form>
      </Card>
      <Card title="Novedades (salen las 3 últimas publicadas en la portada de cada quiniela)">
        <ul className="grid gap-2">
          {notes.map((n) => (
            <li key={n.id} className="grid gap-1 rounded-xl border border-[var(--color-border)] p-3 text-sm">
              <p>
                <b>{n.title}</b> <span className="font-mono text-[0.6rem] uppercase text-[var(--color-muted-foreground)]">{n.type} · {n.publishedAt ? `publicada ${ago(n.publishedAt)}` : "borrador"}</span>
              </p>
              <p className="whitespace-pre-line text-xs text-[var(--color-muted-foreground)]">{n.body}</p>
              <div className="flex gap-2">
                <form action={publishNoteAction}>
                  <input type="hidden" name="id" value={n.id} />
                  <input type="hidden" name="publish" value={n.publishedAt ? "0" : "1"} />
                  <button className={btn}>{n.publishedAt ? "Despublicar" : "Publicar"}</button>
                </form>
                <form action={deleteNoteAction}>
                  <input type="hidden" name="id" value={n.id} />
                  <button className={btnDanger}>Borrar</button>
                </form>
              </div>
            </li>
          ))}
          {notes.length === 0 && <li className="text-sm text-[var(--color-muted-foreground)]">Aún no hay novedades.</li>}
        </ul>
      </Card>
    </>
  );
}
