"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Huecos de AdSense (docs/v2/PUBLICIDAD.md §8). Apagado mientras no exista
 * NEXT_PUBLIC_ADSENSE_CLIENT: no reserva espacio ni carga nada.
 *
 * Reglas:
 * - Solo bloques manuales (nada de anuncios automáticos: taparían la barra
 *   inferior y el botón de guardar).
 * - Nunca entre controles de pronóstico (clics accidentales).
 * - Sin anuncios en las quinielas con Pase 20+ (`hideAds`) ni dentro de la
 *   app nativa: AdSense no se permite en WebViews; allí irá AdMob.
 * - Sin refresco: un anuncio por montaje; al navegar se monta otro.
 */

const CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT; // ca-pub-…
// {"pool-home-top":"1234567890", …}: id del bloque de anuncios por ubicación.
const SLOTS: Record<string, string> = (() => {
  try {
    return JSON.parse(process.env.NEXT_PUBLIC_ADSENSE_SLOTS ?? "{}");
  } catch {
    return {};
  }
})();

/** La app de Capacitor añade este token a su user agent (ADR-003). */
export const NATIVE_APP_UA = "QuiniFutApp";

export type AdPlacement =
  | "pool-home-top"
  | "pool-home-bottom"
  | "ranking"
  | "round-top"
  | "round-bottom"
  | "match-top"
  | "match-bottom"
  | "public-list"
  | "public-sidebar";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

// Arriba de la página: banner horizontal (bajo). Abajo y en listas: tamaño libre.
const BANNER: AdPlacement[] = ["pool-home-top", "round-top", "match-top"];

export function AdSlot({ placement, hideAds = false, className }: { placement: AdPlacement; hideAds?: boolean; className?: string }) {
  const banner = BANNER.includes(placement);
  const slot = SLOTS[placement];
  const path = usePathname();
  const ref = useRef<HTMLModElement>(null);
  // Se decide en cliente (user agent): en servidor no se pinta nada.
  const [show, setShow] = useState(false);

  useEffect(() => {
    setShow(Boolean(CLIENT && slot && !hideAds && !navigator.userAgent.includes(NATIVE_APP_UA)));
  }, [slot, hideAds]);

  useEffect(() => {
    if (!show || !ref.current || ref.current.dataset.adsbygoogleStatus) return;
    try {
      (window.adsbygoogle = window.adsbygoogle ?? []).push({});
    } catch {
      // bloqueador de anuncios o script aún no cargado: el hueco queda vacío
    }
  }, [show, path]);

  if (!show) return null;
  return (
    <aside aria-label="Publicidad" className={cn("grid gap-1", className)}>
      <span className="font-mono text-[0.55rem] uppercase tracking-[0.24em] text-[var(--color-muted-foreground)]">Publicidad</span>
      {/* Alto reservado: sin saltos de contenido (CLS) al llegar el anuncio. */}
      <div className={cn("overflow-hidden rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)]", banner ? "h-[100px]" : "min-h-[250px]")}>
        <ins
          key={path}
          ref={ref}
          className="adsbygoogle block"
          // Banner: alto fijo por CSS (permitido por AdSense) para que no crezca en móvil.
          style={banner ? { display: "block", width: "100%", height: 100 } : { display: "block" }}
          data-ad-client={CLIENT}
          data-ad-slot={slot}
          {...(banner ? {} : { "data-ad-format": "auto", "data-full-width-responsive": "true" })}
        />
      </div>
      <Script id="adsbygoogle-js" strategy="lazyOnload" crossOrigin="anonymous" src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`} />
    </aside>
  );
}
