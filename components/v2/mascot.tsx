import { cn } from "@/lib/utils";

/**
 * Mascota de QuiniFut (provisional: la del Mundial). Un único punto de cambio
 * para cuando haya una nueva. `idle` = balanceo suave (respeta reduced-motion).
 */
export function Mascot({ className, idle = false, halo = false }: { className?: string; idle?: boolean; halo?: boolean }) {
  return (
    <span className={cn("relative inline-block", className)}>
      {halo && <span aria-hidden className="absolute inset-[10%] rounded-full bg-[var(--color-arena)]/25 blur-2xl" />}
      {/* eslint-disable-next-line @next/next/no-img-element -- WebP pre-dimensionado, sin optimizador */}
      <img src="/mascota-400.webp" alt="" width={400} height={600} className={cn("relative h-full w-auto drop-shadow-xl", idle && "tutorial-mascot-idle")} />
    </span>
  );
}
