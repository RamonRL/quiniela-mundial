"use client";

import { Crest } from "@/components/v2/crest";
import type { Outcome } from "@/lib/scoring/quiniela";
import { cn } from "@/lib/utils";

export type PickTeam = { name: string; short?: string | null; crest: string | null; color: string };

const css = (c: string) => ({ "--c": c }) as React.CSSProperties;

/** ¿Quién gana? Cada opción se llena con el color de su club. `big` = paso a paso. */
export function WinnerPicker({ home, away, value, onChange, big = false }: { home: PickTeam; away: PickTeam; value: Outcome | null; onChange: (o: Outcome) => void; big?: boolean }) {
  const team = (t: PickTeam, o: "H" | "A", role: string) => {
    const on = value === o;
    return (
      <button
        type="button"
        aria-pressed={on}
        onClick={() => onChange(o)}
        style={css(t.color)}
        className={cn(
          "club press relative grid min-w-0 content-center justify-items-center gap-2 rounded-2xl px-2 text-center",
          big ? "min-h-56 py-6 sm:min-h-64" : "min-h-32 py-3",
          on ? "bg-[var(--club)] text-[var(--club-ink)]" : "bg-[var(--color-foreground)]/5 hover:bg-[var(--color-foreground)]/10",
          value && !on && "opacity-55",
        )}
      >
        <Crest name={t.name} crestPath={t.crest} color={t.color} size={big ? 88 : 48} className={cn("transition-transform duration-300 ease-spring", on && "scale-110")} />
        <span className={cn("max-w-full text-balance break-words font-display !leading-none", big ? "text-2xl" : "text-lg")}>{t.name}</span>
        <span className={cn("text-xs", !on && "text-[var(--color-muted-foreground)]")}>{role}</span>
      </button>
    );
  };
  const draw = value === "D";
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] gap-2">
      {team(home, "H", "Local")}
      <button
        type="button"
        aria-pressed={draw}
        onClick={() => onChange("D")}
        className={cn(
          "press grid place-content-center rounded-2xl px-3 font-display",
          big ? "text-xl" : "text-base",
          draw ? "bg-[var(--color-foreground)] text-[var(--color-bg)]" : "bg-[var(--color-foreground)]/5 text-[var(--color-muted-foreground)] hover:bg-[var(--color-foreground)]/10",
          value && !draw && "opacity-55",
        )}
      >
        Empate
      </button>
      {team(away, "A", "Visita")}
    </div>
  );
}
