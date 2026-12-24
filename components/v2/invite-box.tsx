"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, QrCode, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/** Invitar: el código grande (tocar = copiar), compartir con la hoja del sistema y QR para quien está al lado. */
export function InviteBox({ code, className }: { code: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("https://quinifut.com");
  useEffect(() => setOrigin(window.location.origin), []);
  const url = `${origin}/i/${code}`;
  const text = `Únete a mi quiniela en QuiniFut (gratis y sin apuestas): ${url}`;

  async function copy(what: string) {
    await navigator.clipboard.writeText(what).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  async function share() {
    if (navigator.share) return void (await navigator.share({ text }).catch(() => {}));
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  return (
    <div className={cn("grid gap-4", className)}>
      <button type="button" onClick={() => copy(code)} aria-label={`Copiar el código ${code}`} className="press grid gap-3 rounded-2xl">
        <span className="flex justify-center gap-2">
          {code.split("").map((ch, i) => (
            <span key={i} style={{ "--i": i } as React.CSSProperties} className="stagger grid aspect-[4/5] max-w-14 flex-1 place-items-center rounded-xl bg-[var(--color-foreground)] font-display text-4xl text-[var(--color-bg)]">
              {ch}
            </span>
          ))}
        </span>
        <span className="flex items-center justify-center gap-1.5 text-sm text-[var(--color-muted-foreground)]">
          {copied ? <Check className="pop size-4 text-[var(--color-success)]" /> : <Copy className="size-4" />}
          {copied ? "Copiado" : "Toca para copiar"}
        </span>
      </button>
      <div className="flex gap-2">
        <Button type="button" size="lg" className="flex-1" onClick={share}>
          <Share2 /> Invitar
        </Button>
        <Sheet>
          <SheetTrigger asChild>
            <Button type="button" size="lg" variant="secondary" className="w-14 px-0" aria-label="Mostrar código QR">
              <QrCode className="!size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom">
            <SheetHeader>
              <SheetTitle>Que lo escaneen</SheetTitle>
              <SheetDescription>Con la cámara del teléfono entran directo.</SheetDescription>
            </SheetHeader>
            <div className="mx-auto mt-5 w-fit rounded-2xl bg-white p-5">
              <QRCodeSVG value={url} size={232} />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}
