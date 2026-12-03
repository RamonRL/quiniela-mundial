"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Invitar: código en fichas tipo OTP, QR y compartir (WhatsApp vía hoja nativa). */
export function InviteBox({ code, url }: { code: string; url: string }) {
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const text = `Únete a mi quiniela en QuiniFut (gratis y sin apuestas): ${url}`;

  async function copy(what: "code" | "link") {
    await navigator.clipboard.writeText(what === "code" ? code : text).catch(() => {});
    setCopied(what);
    setTimeout(() => setCopied(null), 2000);
  }
  async function share() {
    if (navigator.share) return void (await navigator.share({ title: "QuiniFut", text, url }).catch(() => {}));
    await copy("link");
  }

  return (
    <section className="relative overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
      <div aria-hidden className="halftone pointer-events-none absolute inset-0 opacity-[0.04]" />
      <div className="relative grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="justify-self-center rounded-xl bg-white p-3 shadow-[var(--shadow-elev-1)]">
          <QRCodeSVG value={url} size={132} />
        </div>
        <div className="grid gap-4">
          <div>
            <p className="font-mono text-[0.6rem] uppercase tracking-[0.32em] text-[var(--color-muted-foreground)]">Invita a tu grupo</p>
            <p className="font-display text-3xl tracking-tight">Más gente, más pique</p>
          </div>
          <button type="button" onClick={() => copy("code")} className="flex w-fit items-center gap-1.5" aria-label={`Copiar código ${code}`}>
            {code.split("").map((ch, i) => (
              <span key={i} className="grid size-11 place-items-center rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] font-display text-2xl">
                {ch}
              </span>
            ))}
            <span className="ml-2 text-[var(--color-muted-foreground)]">{copied === "code" ? <Check className="size-5 text-[var(--color-arena)]" /> : <Copy className="size-5" />}</span>
          </button>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={share}>
              <Share2 className="size-4" /> Compartir enlace
            </Button>
            <Button type="button" variant="outline" onClick={() => copy("link")}>
              {copied === "link" ? <Check className="size-4" /> : <Copy className="size-4" />} {copied === "link" ? "Copiado" : "Copiar enlace"}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
