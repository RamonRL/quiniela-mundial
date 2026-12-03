"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Clock, Target, Trophy } from "lucide-react";
import { Mascot } from "@/components/v2/mascot";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { WELCOME_CLOSED_EVENT } from "@/components/leagues/league-welcome-dialog";

/** Bienvenida al entrar (`?bienvenida=1`) o crear (`?bienvenida=creada`) una quiniela. */
export function WelcomeDialog({ poolName, poolId, mode }: { poolName: string; poolId: number; mode: "marcador" | "solo_ganador" }) {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const kind = params.get("bienvenida");
  if (!kind) return null;
  const created = kind === "creada";
  const close = () => {
    router.replace(created ? `${path}#invitar` : path, { scroll: created });
    // Tras la bienvenida arranca el tutorial (si toca).
    window.dispatchEvent(new Event(WELCOME_CLOSED_EVENT));
  };
  const steps = [
    { icon: Target, text: mode === "marcador" ? "Pronostica el marcador de cada partido: 5 pts si lo clavas, hasta 1 si te acercas." : "Elige local, empate o visita en cada partido: 1 pt por acierto." },
    { icon: Clock, text: "Puedes cambiar tus pronósticos hasta que empiece cada partido." },
    { icon: Trophy, text: "Los puntos se suman solos al terminar el partido y el ranking se mueve en vivo." },
  ];
  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent className="overflow-hidden sm:max-w-md">
        <div aria-hidden className="spotlight pointer-events-none absolute inset-0" />
        <div className="relative grid justify-items-center gap-3 text-center">
          <Mascot idle halo className="h-36" />
          <DialogTitle className="font-display text-3xl tracking-tight">{created ? "¡Quiniela creada!" : "¡Ya estás dentro!"}</DialogTitle>
          <DialogDescription className="font-editorial italic">
            {created ? `Ahora invita a tu grupo a «${poolName}» con el código o el enlace.` : `Bienvenido a «${poolName}». Así funciona:`}
          </DialogDescription>
        </div>
        {!created && (
          <ul className="relative grid gap-2">
            {steps.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)]/50 p-3 text-sm">
                <Icon className="mt-0.5 size-4 shrink-0 text-[var(--color-arena)]" />
                {text}
              </li>
            ))}
          </ul>
        )}
        <div className="relative grid gap-2">
          {created ? (
            <Button size="lg" onClick={close}>
              Ver código para invitar
            </Button>
          ) : (
            <Button asChild size="lg">
              <Link href={`/quinielas/${poolId}/jornada`}>Empezar a pronosticar</Link>
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
