import Image from "next/image";
import { BRAND } from "@/lib/brand";

/**
 * Wordmark de la marca (QuiniFut) con variante por tema. Renderiza ambos PNG y
 * deja que CSS decida cuál se ve: el blanco en `.dark` (default), el negro
 * en claro. No hace falta hook de tema en cliente — así evitamos el flash
 * mientras hidrata y funciona igual de bien en SSR/edge.
 *
 * Dimensiones intrínsecas fijas (1200×319, las del PNG); la altura visible
 * se controla con `className` ("h-9 w-auto", "h-12 w-auto", etc.).
 */
export function BrandWordmark({
  priority,
  className,
}: {
  priority?: boolean;
  className?: string;
}) {
  return (
    <>
      {/* Dark theme (default): wordmark blanco */}
      <Image
        src="/hlogo.png"
        alt={BRAND.name}
        width={1200}
        height={319}
        priority={priority}
        // Se pinta a ≤ 48 px de alto (~180 px de ancho): sin sizes, Next servía la de 1920 px.
        sizes="(min-width: 1024px) 240px, 180px"
        className={`hidden dark:block ${className ?? ""}`.trim()}
      />
      {/* Light theme: wordmark negro */}
      <Image
        src="/hlogo-light.png"
        alt={BRAND.name}
        width={1200}
        height={319}
        priority={priority}
        // Se pinta a ≤ 48 px de alto (~180 px de ancho): sin sizes, Next servía la de 1920 px.
        sizes="(min-width: 1024px) 240px, 180px"
        className={`block dark:hidden ${className ?? ""}`.trim()}
      />
    </>
  );
}
