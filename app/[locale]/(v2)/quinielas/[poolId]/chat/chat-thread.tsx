"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, RotateCw, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Face } from "@/components/v2/ranking";
import { cn } from "@/lib/utils";

type Msg = { id: number; body: string; createdAt: string; deleted: boolean; userId: string; nickname: string | null; avatarUrl: string | null };
/** Lo que acabo de escribir: se ve al instante y se confirma después. */
type Draft = { key: number; body: string; failed: boolean };

const time = new Intl.DateTimeFormat("es-MX", { hour: "numeric", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long" });
function dayLabel(iso: string) {
  const d = new Date(iso);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86_400_000);
  return days === 0 ? "Hoy" : days === 1 ? "Ayer" : dayFmt.format(d);
}

/** Chat por polling (cada 5 s, solo con la pestaña visible). */
export function ChatThread({ poolId, me, canModerate }: { poolId: number; me: string; canModerate: boolean }) {
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [text, setText] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [unseen, setUnseen] = useState(false);
  const lastId = useRef(0);
  const key = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  const url = `/api/v2/pools/${poolId}/chat`;

  const load = useCallback(async () => {
    const r = await fetch(`${url}?after=${lastId.current}`, { cache: "no-store" }).catch(() => null);
    if (!r?.ok) return;
    const { messages } = (await r.json()) as { messages: Msg[] };
    // Dos cargas pueden cruzarse (sondeo + envío): solo entra lo que no esté.
    const fresh = messages.filter((m) => m.id > lastId.current);
    if (fresh.length) {
      if (lastId.current && !atEnd.current && fresh.some((m) => m.userId !== me)) setUnseen(true);
      lastId.current = fresh[fresh.length - 1].id;
    }
    setMsgs((m) => [...(m ?? []), ...fresh].slice(-200));
  }, [url, me]);

  useEffect(() => {
    void load();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 5_000);
    return () => clearInterval(t);
  }, [load]);

  const toEnd = (behavior: ScrollBehavior = "auto") => box.current?.scrollTo({ top: box.current.scrollHeight, behavior });
  // Sigue la conversación solo si ya estabas al final: leer lo de arriba no se interrumpe.
  useLayoutEffect(() => {
    if (atEnd.current) toEnd();
  }, [msgs, drafts]);

  async function post(d: Draft) {
    atEnd.current = true;
    setDrafts((all) => [...all.filter((x) => x.key !== d.key), { ...d, failed: false }]);
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: d.body }) }).catch(() => null);
    if (!r?.ok) {
      setDrafts((all) => all.map((x) => (x.key === d.key ? { ...x, failed: true } : x)));
      toast.error(r?.status === 429 ? "Vas muy rápido. Espera un momento." : "No se envió. Toca el mensaje para reintentar.");
      return;
    }
    await load();
    setDrafts((all) => all.filter((x) => x.key !== d.key));
  }

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText("");
    void post({ key: ++key.current, body, failed: false });
  }

  async function remove(id: number) {
    setOpen(null);
    const r = await fetch(`${url}?id=${id}`, { method: "DELETE" }).catch(() => null);
    if (r?.ok) setMsgs((m) => m?.map((x) => (x.id === id ? { ...x, deleted: true, body: "" } : x)) ?? null);
    else toast.error("No se pudo borrar.");
  }

  const bubble = "whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-left";
  const mineCls = "bg-[var(--color-brand)] text-white";
  return (
    <div className="-mb-4 flex h-[calc(100dvh-9.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] min-h-80 flex-col gap-3 lg:-mb-6 lg:h-[calc(100dvh-7rem)]">
      <h1 className="font-display text-4xl sm:text-5xl">Chat</h1>
      <div className="relative min-h-0 flex-1">
        <div
          ref={box}
          role="log"
          aria-label="Mensajes"
          onScroll={(e) => {
            const b = e.currentTarget;
            atEnd.current = b.scrollHeight - b.scrollTop - b.clientHeight < 80;
            if (atEnd.current) setUnseen(false);
          }}
          className="flex h-full flex-col overflow-y-auto overscroll-contain rounded-2xl bg-[var(--color-surface)] p-3 sm:p-4"
        >
          {msgs?.length === 0 && drafts.length === 0 && (
            <div className="m-auto grid justify-items-center gap-4 text-center">
              <p className="font-display text-3xl">Rompe el hielo</p>
              <div className="flex max-w-sm flex-wrap justify-center gap-2">
                {["¿Listos para la jornada?", "Este torneo es mío", "¿Quién ya pronosticó?"].map((s) => (
                  <Button key={s} type="button" variant="secondary" onClick={() => void post({ key: ++key.current, body: s, failed: false })}>
                    {s}
                  </Button>
                ))}
              </div>
            </div>
          )}
          <div className="mt-auto" />
          {msgs?.map((m, i) => {
            const prev = msgs[i - 1];
            const mine = m.userId === me;
            const newDay = !prev || dayLabel(prev.createdAt) !== dayLabel(m.createdAt);
            const first = newDay || prev.userId !== m.userId;
            const name = m.nickname ?? "Participante";
            const canDelete = !m.deleted && (mine || canModerate);
            return (
              <div key={m.id} className="contents">
                {newDay && <p className="mx-auto pb-1 pt-5 text-xs font-semibold text-[var(--color-muted-foreground)] first-letter:uppercase">{dayLabel(m.createdAt)}</p>}
                <div className={cn("flex items-end gap-2", mine ? "justify-end" : "pr-10", first ? "pt-3" : "pt-1")}>
                  {!mine && (first ? <Face row={{ name, avatarUrl: m.avatarUrl }} className="size-8 shrink-0 self-start text-[0.7rem]" /> : <span className="w-8 shrink-0" />)}
                  <div className={cn("grid min-w-0 max-w-[85%] gap-1", mine && "justify-items-end")}>
                    {first && !mine && <span className="px-1 text-sm font-semibold">{name}</span>}
                    <button type="button" aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)} className={cn(bubble, "select-text!", m.deleted ? "border border-[var(--color-border)] text-[var(--color-muted-foreground)]" : mine ? mineCls : "bg-[var(--color-surface-2)]")}>
                      {m.deleted ? "Mensaje borrado" : m.body}
                    </button>
                    {open === m.id && (
                      <span className="flex h-11 items-center gap-1 px-1 text-xs text-[var(--color-muted-foreground)]">
                        {time.format(new Date(m.createdAt))}
                        {canDelete && (
                          <button type="button" onClick={() => void remove(m.id)} className="press flex h-11 items-center gap-1.5 px-2 font-semibold text-[var(--color-danger)]">
                            <Trash2 className="size-4" /> Borrar
                          </button>
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {drafts.map((d) => (
            <div key={d.key} className="flex justify-end pt-1">
              <button type="button" disabled={!d.failed} onClick={() => void post(d)} className={cn(bubble, "max-w-[85%]", d.failed ? "flex items-center gap-2 border border-[var(--color-danger)]" : `${mineCls} opacity-70`)}>
                {d.body} {d.failed && <RotateCw className="size-4 shrink-0 text-[var(--color-danger)]" aria-label="Reintentar" />}
              </button>
            </div>
          ))}
        </div>
        {unseen && (
          <Button type="button" variant="secondary" onClick={() => toEnd("smooth")} className="pop absolute bottom-3 left-1/2 -ml-24 w-48 rounded-full shadow-lg">
            <ArrowDown /> Mensajes nuevos
          </Button>
        )}
      </div>
      <form onSubmit={submit} className="flex items-end gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // Intro envía; con Mayús, salto de línea.
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
          }}
          rows={1}
          maxLength={500}
          enterKeyHint="send"
          aria-label="Mensaje"
          placeholder="Escribe un mensaje"
          className="field-sizing-content max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-3xl border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] px-5 py-3 text-base leading-snug placeholder:text-[var(--color-muted-foreground)] focus-visible:border-[var(--color-arena)] focus-visible:outline-none"
        />
        {/* preventDefault al pulsar: el teclado del móvil no se cierra entre mensajes. */}
        <Button type="submit" size="icon" className="size-12 shrink-0 rounded-full" disabled={!text.trim()} aria-label="Enviar" onPointerDown={(e) => e.preventDefault()}>
          <Send />
        </Button>
      </form>
    </div>
  );
}
