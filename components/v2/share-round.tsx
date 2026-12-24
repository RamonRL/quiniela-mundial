"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/** Comparte la imagen "mi jornada" como archivo (WhatsApp, Instagram…); si no se puede, la descarga. */
export function ShareRound({ poolId, round, className }: { poolId: number; round: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  async function share() {
    setBusy(true);
    try {
      const r = await fetch(`/api/v2/pools/${poolId}/share?round=${encodeURIComponent(round)}`);
      if (!r.ok) throw new Error(String(r.status));
      const file = new File([await r.blob()], `quinifut-${round}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: "Mi jornada en QuiniFut ⚽" }).catch(() => {});
      } else {
        const url = URL.createObjectURL(file);
        const a = Object.assign(document.createElement("a"), { href: url, download: file.name });
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch {
      toast.error("No se pudo generar la imagen.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <button
      type="button"
      onClick={share}
      disabled={busy}
      className={cn("press flex h-11 shrink-0 items-center gap-2 rounded-xl border border-[var(--color-border-strong)] px-4 text-sm font-semibold hover:bg-[var(--color-surface-2)] disabled:opacity-60", className)}
    >
      <Share2 className="size-4 text-[var(--color-arena)]" /> {busy ? "Generando…" : "Compartir mi jornada"}
    </button>
  );
}
