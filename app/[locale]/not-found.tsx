import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LostScreen } from "@/components/v2/lost-screen";

export const metadata = { title: "Página no encontrada", robots: { index: false } };

export default function NotFound() {
  return (
    <LostScreen title="Fuera de lugar" text="Esta página no existe, cambió de sitio o es de una quiniela en la que no participas.">
      <Button asChild size="lg"><Link href="/quinielas">Mis quinielas</Link></Button>
      <Button asChild size="lg" variant="secondary"><Link href="/liga-mx/calendario">Calendario</Link></Button>
    </LostScreen>
  );
}
