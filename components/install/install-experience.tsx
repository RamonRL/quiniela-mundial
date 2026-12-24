"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Download, MoreVertical, Plus, Share } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";

/** Draft de WICG: `lib.dom.d.ts` no lo expone. */
type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Platform = "ios" | "android" | "desktop";

function detectPlatform(): Platform {
  const ua = navigator.userAgent.toLowerCase();
  // iPadOS se presenta como Mac: lo delata la pantalla táctil.
  if (/iphone|ipad|ipod/.test(ua) || (/macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  return /android/.test(ua) ? "android" : "desktop";
}

const STEPS = {
  ios: [
    { icon: Share, title: "Toca Compartir", text: "El cuadro con la flecha hacia arriba, en la barra del navegador." },
    { icon: Plus, title: "Agregar a inicio", text: "Baja en el menú si no lo ves de entrada." },
    { icon: Check, title: "Toca Agregar", text: "Arriba a la derecha. Listo." },
  ],
  android: [
    { icon: MoreVertical, title: "Abre el menú", text: "Los tres puntos, arriba a la derecha en Chrome." },
    { icon: Plus, title: "Instalar app", text: "O «Agregar a pantalla de inicio», según tu teléfono." },
    { icon: Check, title: "Confirma", text: "Listo." },
  ],
};

export function InstallExperience() {
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [installed, setInstalled] = useState(false);
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    setPlatform(detectPlatform());
    setInstalled(matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    // Chrome decide cuándo lo ofrece; si no llega, quedan los pasos a mano.
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    if ((await prompt.userChoice).outcome === "accepted") setInstalled(true);
    setPrompt(null);
  }

  const icon = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/icon.png" alt="" width={96} height={96} className="size-24 rounded-[22px] shadow-xl" />
  );

  if (!platform) return <div role="status" className="grid gap-4"><span className="sr-only">Cargando…</span><span className="skeleton size-24 rounded-[22px]" /><span className="skeleton h-28 rounded-2xl" /></div>;

  if (installed)
    return (
      <div className="page-in grid flex-1 content-center justify-items-center gap-5 text-center">
        <span className="pop">{icon}</span>
        <h1 className="font-display text-5xl">Ya la tienes</h1>
        <p className="text-[var(--color-muted-foreground)]">Búscala como {BRAND.name} en tu pantalla de inicio.</p>
        <Button asChild size="lg">
          <Link href="/quinielas">Ir a mis quinielas <ArrowRight /></Link>
        </Button>
      </div>
    );

  if (platform === "desktop")
    return (
      <div className="page-in grid flex-1 content-center justify-items-center gap-6 text-center">
        <h1 className="text-balance font-display text-5xl">Llévala en tu teléfono</h1>
        <p className="text-pretty text-[var(--color-muted-foreground)]">Apunta la cámara al código y te decimos cómo dejarla en tu pantalla de inicio.</p>
        <div className="rounded-3xl bg-white p-5">
          <QRCodeSVG value={`${BRAND.url}/instalar`} size={220} level="M" marginSize={0} fgColor="#0e1014" bgColor="#ffffff" title="Código QR para instalar la app" />
        </div>
        {prompt && (
          <Button variant="secondary" size="lg" onClick={install}>
            <Download /> Instalar en esta computadora
          </Button>
        )}
      </div>
    );

  return (
    <div className="page-in grid flex-1 content-start gap-8">
      <div className="flex items-center gap-5">
        {icon}
        <h1 className="text-balance font-display text-5xl">Déjala en tu inicio</h1>
      </div>
      <p className="text-pretty text-[var(--color-muted-foreground)]">Se abre como cualquier app, a pantalla completa. Sin tienda y casi sin ocupar espacio.</p>
      {prompt ? (
        <Button size="lg" className="h-16 text-lg" onClick={install}>
          <Download /> Instalar {BRAND.name}
        </Button>
      ) : (
        <ol className="grid gap-6">
          {STEPS[platform].map((s, i) => (
            <li key={s.title} className="stagger flex items-center gap-4" style={{ "--i": i } as React.CSSProperties}>
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[var(--color-foreground)] text-[var(--color-bg)]">
                <s.icon className="size-6" />
              </span>
              <span className="grid">
                <span className="font-display text-2xl">{i + 1}. {s.title}</span>
                <span className="text-[var(--color-muted-foreground)]">{s.text}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
