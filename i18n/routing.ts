import { defineRouting } from "next-intl/routing";

/** QuiniFut: solo español de México, sin prefijo de idioma en las URLs. */
export const routing = defineRouting({
  locales: ["es"],
  defaultLocale: "es",
  localePrefix: "as-needed",
  // QuiniFut es solo es-MX: no se redirige por Accept-Language ni cookie.
  localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];
