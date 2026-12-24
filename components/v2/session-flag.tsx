"use client";

import { useLayoutEffect } from "react";

const FLAG = `document.documentElement.toggleAttribute("data-in",/(^|; )sb-[^=]*auth-token/.test(document.cookie))`;

/**
 * Marca <html data-in> si hay sesión, sin tocar el servidor: las páginas
 * públicas siguen saliendo de caché y aun así no invitan a "crear cuenta" a
 * quien ya está dentro. El script evita el parpadeo en la primera carga; el
 * efecto cubre la navegación interna. Solo decide qué enlaces se ven.
 */
export function SessionFlag() {
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-in", /(^|; )sb-[^=]*auth-token/.test(document.cookie));
  }, []);
  return <script dangerouslySetInnerHTML={{ __html: FLAG }} />;
}
