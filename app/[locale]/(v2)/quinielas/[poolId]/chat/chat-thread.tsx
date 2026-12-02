"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Msg = { id: number; body: string; createdAt: string; deleted: boolean; userId: string; nickname: string | null };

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
      requestAnimationFrame(() => bottom.current?.scrollIntoView({ behavior: "smooth" }));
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

  const fmt = new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" });
  return (
    <div className="grid gap-3">
      <div className="grid max-h-[60dvh] gap-2 overflow-y-auto rounded-xl border border-[var(--color-border)] p-3">
        {msgs.length === 0 && <p className="text-sm text-[var(--color-muted-foreground)]">Todavía no hay mensajes. Saluda al grupo.</p>}
        {msgs.map((m) => (
          <div key={m.id} className={`grid gap-0.5 ${m.userId === me ? "justify-items-end" : ""}`}>
            <span className="text-[10px] text-[var(--color-muted-foreground)]">
              {m.nickname ?? "?"} · {fmt.format(new Date(m.createdAt))}
              {!m.deleted && (canModerate || m.userId === me) && (
                <button type="button" onClick={() => remove(m.id)} className="ml-2 underline">
                  borrar
                </button>
              )}
            </span>
            <p
              className={`max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-1.5 text-sm ${
                m.userId === me ? "bg-[color-mix(in_oklch,var(--color-arena)_14%,transparent)]" : "bg-[var(--color-surface-2)]"
              }`}
            >
              {m.deleted ? <i className="text-[var(--color-muted-foreground)]">Mensaje borrado</i> : m.body}
            </p>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      <form onSubmit={send} className="flex gap-2">
        <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Escribe un mensaje" />
        <Button type="submit" disabled={sending || !text.trim()}>
          Enviar
        </Button>
      </form>
    </div>
  );
}
