"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { cn, initials } from "@/lib/utils";

type Msg = { id: number; body: string; createdAt: string; deleted: boolean; userId: string; nickname: string | null; avatarUrl: string | null };

/** Chat por polling (cada 5 s, solo con la pestaña visible). */
export function ChatThread({ poolId, canModerate }: { poolId: number; canModerate: boolean }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [me, setMe] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const lastId = useRef(0);
  const bottom = useRef<HTMLDivElement>(null);
  const url = `/api/v2/pools/${poolId}/chat`;

  const load = useCallback(async () => {
    const r = await fetch(`${url}?after=${lastId.current}`, { cache: "no-store" }).catch(() => null);
    if (!r?.ok) return;
    const d = (await r.json()) as { messages: Msg[]; me: string };
    setMe(d.me);
    if (d.messages.length) {
      lastId.current = d.messages[d.messages.length - 1].id;
      setMsgs((m) => [...m, ...d.messages].slice(-200));
      requestAnimationFrame(() => {
        const box = bottom.current?.parentElement;
        if (box) box.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
      });
    }
  }, [url]);

  useEffect(() => {
    void load();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 5_000);
    return () => clearInterval(t);
  }, [load]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) }).catch(() => null);
    setSending(false);
    if (!r?.ok) {
      toast.error(r?.status === 429 ? "Vas muy rápido. Espera un momento." : "No se pudo enviar.");
      return;
    }
    setText("");
    void load();
  }

  async function remove(id: number) {
    const r = await fetch(`${url}?id=${id}`, { method: "DELETE" }).catch(() => null);
    if (r?.ok) setMsgs((m) => m.map((x) => (x.id === id ? { ...x, deleted: true, body: "" } : x)));
  }

  // Hora si es de hoy; fecha corta si no.
  const today = new Date().toDateString();
  const time = new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit" });
  const date = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const when = (iso: string) => (new Date(iso).toDateString() === today ? time : date).format(new Date(iso));
  return (
    <div className="grid gap-3">
      <div className="relative grid max-h-[62dvh] min-h-[40dvh] content-start gap-3 overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
        <div aria-hidden className="halftone pointer-events-none absolute inset-0 opacity-[0.03]" />
        {msgs.length === 0 && <p className="relative py-10 text-center font-editorial text-sm italic text-[var(--color-muted-foreground)]">Todavía no hay mensajes. Rompe el hielo.</p>}
        {msgs.map((m, i) => {
          const mine = m.userId === me;
          const grouped = msgs[i - 1]?.userId === m.userId;
          return (
            <div key={m.id} className={cn("relative flex items-end gap-2", mine && "flex-row-reverse", grouped && "-mt-2")}>
              {!mine && (
                <Avatar className={cn("size-8 shrink-0 border border-[var(--color-border)]", grouped && "invisible")}>
                  {m.avatarUrl ? <AvatarImage src={m.avatarUrl} alt="" /> : null}
                  <AvatarFallback className="text-[0.6rem]">{initials(m.nickname ?? "?")}</AvatarFallback>
                </Avatar>
              )}
              <div className={cn("grid max-w-[80%] gap-0.5", mine && "justify-items-end")}>
                {!grouped && (
                  <span className="px-1 font-mono text-[0.58rem] uppercase tracking-[0.16em] text-[var(--color-muted-foreground)]">
                    {mine ? "Tú" : (m.nickname ?? "?")} · {when(m.createdAt)}
                    {!m.deleted && (canModerate || mine) && (
                      <button type="button" onClick={() => remove(m.id)} className="ml-2 normal-case tracking-normal underline">
                        borrar
                      </button>
                    )}
                  </span>
                )}
                <p
                  className={cn(
                    "whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm",
                    mine ? "rounded-br-md bg-[var(--color-arena)] text-white shadow-[var(--shadow-arena)]" : "rounded-bl-md bg-[var(--color-surface-2)]",
                    m.deleted && "bg-transparent text-[var(--color-muted-foreground)] line-through shadow-none",
                  )}
                >
                  {m.deleted ? "Mensaje borrado" : m.body}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      <form onSubmit={send} className="flex gap-2">
        <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Escribe un mensaje" className="h-12 rounded-full px-5" />
        <Button type="submit" size="icon" className="size-12 shrink-0 rounded-full" disabled={sending || !text.trim()} aria-label="Enviar">
          <Send className="size-5" />
        </Button>
      </form>
    </div>
  );
}
