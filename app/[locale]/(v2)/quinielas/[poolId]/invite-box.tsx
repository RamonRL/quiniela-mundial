"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function InviteBox({ code, url }: { code: string; url: string }) {
  const [copied, setCopied] = useState(false);
  const text = `Únete a mi quiniela en QuiniFut (gratis y sin apuestas): ${url}`;

  async function share() {
    if (navigator.share) {
      await navigator.share({ title: "QuiniFut", text, url }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Card>
      <CardHeader><CardTitle>Invitar</CardTitle></CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="justify-self-center rounded-lg bg-white p-3">
          <QRCodeSVG value={url} size={132} />
        </div>
        <div className="grid gap-3">
          <p className="text-sm text-[var(--color-muted-foreground)]">Código</p>
          <p className="font-mono text-3xl font-black tracking-[0.2em]">{code}</p>
          <Button type="button" variant="outline" onClick={share}>{copied ? "¡Copiado!" : "Compartir enlace"}</Button>
        </div>
      </CardContent>
    </Card>
  );
}
