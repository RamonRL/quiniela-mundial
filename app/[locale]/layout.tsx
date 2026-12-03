import type { Metadata, Viewport } from "next";
import {
  Big_Shoulders,
  DM_Sans,
  JetBrains_Mono,
  Mona_Sans,
} from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { BRAND } from "@/lib/brand";
import { NavigationProgress } from "@/components/shell/navigation-progress";
import { OrganizationLD, WebApplicationLD } from "@/components/seo/jsonld";
import { GoogleTag } from "@/components/analytics/google-tag";
import { Analytics } from "@vercel/analytics/next";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import "../globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans-loaded",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const bigShoulders = Big_Shoulders({
  subsets: ["latin"], // es-MX: á, ñ, ¿, ¡ están en latin; latin-ext duplicaba ficheros
  // Solo el 800 de .font-display: es la fuente de los titulares (el LCP); 700/900 se sintetizan.
  weight: ["800"],
  variable: "--font-display-loaded",
  display: "swap",
});

// Mona Sans: la grotesque variable de GitHub. Ejes wght + wdth y un
// dibujo geométrico con terminaciones bien resueltas dan un cuerpo
// moderno con personalidad técnica. Cargamos el peso 800 además del
// 700 para tener un ExtraBold que dé contraste real en los `<strong>`
// del cuerpo de las noticias frente al regular 400.
const monaSans = Mona_Sans({
  subsets: ["latin"], // es-MX: á, ñ, ¿, ¡ están en latin; latin-ext duplicaba ficheros
  // Solo cuerpo editorial (400) y <strong> (800): cada peso extra son 2 ficheros (normal + itálica).
  weight: ["400", "800"],
  style: ["normal", "italic"],
  variable: "--font-editorial-loaded",
  display: "swap",
  // Secundaria: no compite con el LCP; se descarga cuando un texto la usa.
  preload: false,
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono-loaded",
  display: "swap",
  preload: false,
});

const appName = BRAND.name;

/**
 * Solo las traducciones que usan los componentes cliente de QuiniFut: sin
 * esto se serializaba todo es.json (116 KB, casi todo de la v1) en cada
 * página. Las rutas de la v1 añaden el resto con <FullMessages>.
 */
const CLIENT_NAMESPACES = ["shell", "ranking", "announcementBar", "tutorial", "install", "installBanner", "login"] as const;
async function clientMessages() {
  const all = (await getMessages()) as Record<string, unknown>;
  return Object.fromEntries(CLIENT_NAMESPACES.filter((n) => n in all).map((n) => [n, all[n]]));
}
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? BRAND.url;

// Plantilla "%s · QuiniFut": cada página declara su título corto. Vocabulario
// de docs/v2/SEO.md y sin términos de apuestas (docs/v2/PUBLICIDAD.md).
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${BRAND.name} · Quiniela Liga MX gratis con amigos, sin apuestas`,
    template: `%s · ${BRAND.name}`,
  },
  description: `${BRAND.tagline}. Crea tu quiniela de la Liga MX, invita a tus amigos o a tu oficina y compite por puntos en un ranking en vivo. Gratis hasta 10 participantes.`,
  applicationName: appName,
  keywords: [
    "quiniela liga mx",
    "quiniela liga mx gratis",
    "quiniela clausura 2027",
    "quiniela con amigos",
    "quiniela para la oficina",
    "quiniela liguilla",
    "pronósticos liga mx",
    "calendario liga mx",
    "tabla general liga mx",
  ],
  authors: [{ name: BRAND.name }],
  creator: BRAND.name,
  publisher: BRAND.name,
  formatDetection: { telephone: false, email: false, address: false },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "es_MX",
    url: siteUrl,
    siteName: BRAND.name,
    title: `${BRAND.name} · Quiniela Liga MX gratis con amigos`,
    description: `${BRAND.tagline}. Ranking en vivo, marcadores en directo y quinielas para la oficina.`,
  },
  twitter: {
    card: "summary_large_image",
    title: BRAND.name,
    description: BRAND.tagline,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  // Verification placeholders. Rellenar tras añadir property en cada
  // herramienta y elegir verificación por meta tag (alternativa: TXT DNS).
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION,
    other: {
      "msvalidate.01": process.env.NEXT_PUBLIC_BING_VERIFICATION ?? "",
    },
  },
  // ─── PWA (iOS + Android) ──────────────────────────────────────────
  // appleWebApp = meta tags apple-mobile-web-app-* que hacen que Safari
  // abra la app en modo standalone (sin barra de navegación) al
  // lanzarla desde el icono del Home Screen.
  appleWebApp: {
    capable: true,
    title: appName,
    statusBarStyle: "default",
  },
  manifest: "/manifest.webmanifest",
};

// Sin `maximumScale: 1` ni `userScalable: false`: Lighthouse / mobile-first
// indexing penaliza cualquier setting que bloquee zoom (a11y). El coste UX
// es asumible — el usuario puede pinch-zoomar accidentalmente, pero gana SEO
// score y es mejor para personas con baja visión.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5efe6" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1014" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Prerenderiza los cuatro locales como rutas estáticas.
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  // Habilita el render estático para este locale (next-intl).
  setRequestLocale(locale);

  return (
    <html
      lang={locale}
      translate="no"
      suppressHydrationWarning
      className={`${dmSans.variable} ${bigShoulders.variable} ${monaSans.variable} ${jetbrains.variable}`}
    >
      <head>
        {/* Sin JS, los reveals quedarían ocultos: forzamos visible. */}
        <noscript>
          {/* eslint-disable-next-line react/no-danger */}
          <style
            dangerouslySetInnerHTML={{
              __html: ".reveal{opacity:1!important;transform:none!important}",
            }}
          />
        </noscript>
      </head>
      <body>
        <NextIntlClientProvider messages={await clientMessages()}>
          <ThemeProvider>
            <NavigationProgress />
            {children}
            <Toaster richColors position="top-center" />
          </ThemeProvider>
          <OrganizationLD />
          <WebApplicationLD />
          <GoogleTag />
          {/* Vercel Web Analytics: reactivado para la fase final (visitantes por
              página, etc.). Se quitó durante grupos para recortar coste. */}
          <Analytics />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
