"use client";

import { useActionState, useState } from "react";
import { AnnouncementBanner } from "@/components/shell/announcement-banner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { announcementAction, type SettingsState } from "./actions";

/** Anuncio fijado con vista previa en vivo de la barra que verán los miembros. */
export function AnnouncementEditor({ poolId, poolName, current }: { poolId: number; poolName: string; current: string }) {
  const [text, setText] = useState(current);
  const [state, action, pending] = useActionState<SettingsState, FormData>(announcementAction, {});
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="poolId" value={poolId} />
      <Textarea name="announcement" value={text} onChange={(e) => setText(e.target.value)} maxLength={280} rows={3} placeholder="Avisos, normas y fechas para todo el grupo" />
      <div className="flex items-center justify-between text-xs text-[var(--color-muted-foreground)]">
        <span>{text.length}/280 · déjalo vacío para quitarlo</span>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Guardando…" : "Publicar anuncio"}
        </Button>
      </div>
      {state.error && <p className="text-sm text-[var(--color-danger)]">{state.error}</p>}
      {state.ok && <p className="text-sm text-[var(--color-muted-foreground)]">Publicado.</p>}
      {text.trim() && (
        <div className="grid gap-1.5">
          <p className="font-mono text-[0.58rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)]">Vista previa</p>
          <div className="overflow-hidden rounded-lg border border-[var(--color-border)]">
            <AnnouncementBanner leagueName={poolName} message={text} label="Anuncio" dismissLabel="Cerrar" />
          </div>
        </div>
      )}
    </form>
  );
}
