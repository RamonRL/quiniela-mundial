import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";

/**
 * Todas las traducciones para los componentes cliente de la v1 (Mundial).
 * El layout raíz solo envía al navegador las que usa QuiniFut; las rutas de
 * la v1, mientras existan, se envuelven con esto. Borrar junto con la v1.
 */
export async function FullMessages({ children }: { children: React.ReactNode }) {
  return <NextIntlClientProvider messages={await getMessages()}>{children}</NextIntlClientProvider>;
}
