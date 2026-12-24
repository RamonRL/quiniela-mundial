"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LostScreen } from "@/components/v2/lost-screen";

export default function ErrorScreen({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <LostScreen title="Al poste" text="Algo falló al cargar esta pantalla. Tus pronósticos guardados siguen a salvo.">
      <Button size="lg" onClick={reset}><RotateCw /> Reintentar</Button>
      <Button asChild size="lg" variant="secondary"><Link href="/">Ir al inicio</Link></Button>
      {error.digest && <p className="w-full pt-3 text-xs text-[var(--color-muted-foreground)]">Código: {error.digest}</p>}
    </LostScreen>
  );
}
