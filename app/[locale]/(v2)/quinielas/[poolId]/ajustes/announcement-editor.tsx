"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { AnnouncementBanner } from "@/components/shell/announcement-banner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { announcementAction, type SettingsState } from "./actions";

/** Anuncio fijado con vista previa en vivo de la barra que verán los miembros. */
export function AnnouncementEditor({ poolId, poolName, current }: { poolId: number; poolName: string; current: string }) {
  const [text, setText] = useState(current);
  const [state, action, pending] = useActionState<SettingsState, FormData>(announcementAction, {});
  useEffect(() => {
    if (state.ok) toast.success("Anuncio publicado");
    if (state.error) toast.error(state.error);
  }, [state]);
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="poolId" value={poolId} />
      {text.trim() && (
        <div className="overflow-hidden rounded-2xl">
          <AnnouncementBanner leagueName={poolName} message={text} label="Así se verá" />
        </div>
      )}
      <Textarea name="announcement" value={text} onChange={(e) => setText(e.target.value)} maxLength={280} rows={3} aria-label="Texto del anuncio" placeholder="Avisos, normas y fechas para todo el grupo" />
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm tabular text-[var(--color-muted-foreground)]">{text.length}/280</span>
        <Button type="submit" disabled={pending || text === current}>
          {current && !text.trim() ? "Quitar anuncio" : "Publicar"}
        </Button>
      </div>
    </form>
  );
}
