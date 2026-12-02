import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";

const APP_NAME = BRAND.name;

/**
 * Web App Manifest. Habilita la instalación como PWA en Android (Chrome,
 * Samsung Internet) y refuerza el modo standalone que Safari ya conoce vía
 * los meta tags apple-mobile-web-app-* de app/layout.tsx.
 *
 * `display: "standalone"` quita la barra del navegador en TODAS las
 * pestañas — no solo la inicial.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    description: BRAND.tagline,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0e1014",
    theme_color: "#0e1014",
    lang: "es-MX",
    // Sizes coinciden con los archivos físicos en app/. Multi-purpose:
    // any (genérico) y maskable (Android adaptativo). favicon.ico va por
    // la convención de app/favicon.ico, no se declara aquí.
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
