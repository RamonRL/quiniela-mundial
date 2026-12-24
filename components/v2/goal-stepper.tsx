"use client";

import { useRef } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Goles de un equipo: `−  2  +`. `null` = sin pronosticar, y se ve como tal
 * ("–"): nunca un 0 que parezca elegido.
 */
export function GoalStepper({ value, onChange, label, max = 30 }: { value: number | null; onChange: (n: number) => void; label: string; max?: number }) {
  const prev = useRef(value ?? 0);
  const up = (value ?? 0) >= prev.current;
  prev.current = value ?? 0;
  const btn = "press grid size-11 place-items-center rounded-full text-[var(--color-muted-foreground)] hover:bg-[var(--color-foreground)]/10 hover:text-[var(--color-foreground)] disabled:opacity-30";
  return (
    <div role="group" aria-label={label} className="flex shrink-0 items-center">
      <button type="button" className={btn} onClick={() => onChange(Math.max(0, (value ?? 0) - 1))} disabled={value === 0} aria-label={value == null ? `${label}: 0` : `Quitar un gol, ${label}`}>
        <Minus className="size-5" />
      </button>
      <span
        aria-live="polite"
        className={cn(
          "grid h-12 w-11 place-items-center overflow-hidden rounded-xl font-display text-3xl tabular transition-colors duration-200",
          value == null ? "bg-[var(--color-foreground)]/5 text-[var(--color-muted-foreground)]" : "bg-[var(--color-foreground)] text-[var(--color-bg)]",
        )}
      >
        <span key={value ?? "x"} className={up ? "digit-up" : "digit-down"}>
          {value ?? "–"}
        </span>
      </span>
      <button type="button" className={btn} onClick={() => onChange(Math.min(max, (value ?? 0) + 1))} disabled={value === max} aria-label={`Sumar un gol, ${label}`}>
        <Plus className="size-5" />
      </button>
    </div>
  );
}
