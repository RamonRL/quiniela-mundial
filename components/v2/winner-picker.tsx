"use client";

import { Crest } from "@/components/v2/crest";
import type { Outcome } from "@/lib/scoring/quiniela";
import { cn } from "@/lib/utils";

export type PickTeam = { name: string; short?: string | null; crest: string | null; color: string };

type Variant = "card" | "tour";

const SIZES = {
  card: { crest: 34, glyph: "size-7 text-base", name: "text-sm", cell: "px-1 py-2.5", digit: "text-2xl", sub: "text-[0.5rem] tracking-[0.16em]", gap: "gap-1.5" },
  tour: { crest: 64, glyph: "size-11 text-2xl", name: "text-base sm:text-xl", cell: "px-2 py-5", digit: "text-4xl sm:text-5xl", sub: "text-[0.6rem] tracking-[0.18em]", gap: "gap-2 sm:gap-3" },
} as const;

/** Selector 1·X·2 (modo solo ganador): el favorito se ilumina, el otro se apaga. */
export function WinnerPicker({
  home,
  away,
  value,
  disabled = false,
  variant = "card",
  onChange,
}: {
  home: PickTeam;
  away: PickTeam;
  value: Outcome | null;
  disabled?: boolean;
  variant?: Variant;
  onChange: (o: Outcome) => void;
}) {
  const s = SIZES[variant];
  const state = (side: "H" | "A") => (value == null ? "idle" : value === side ? "win" : value === "D" ? "tie" : "lose");
  return (
    <div className={variant === "tour" ? "space-y-5" : "space-y-3"}>
      <div className={cn("grid grid-cols-[1fr_auto_1fr] items-center", s.gap)}>
        <TeamPole team={home} align="start" size={s.crest} nameClass={s.name} state={state("H")} />
        <span
          aria-hidden
          className={cn(
            "grid shrink-0 place-items-center rounded-md font-display leading-none transition-all duration-200",
            s.glyph,
            value == null ? "border border-dashed border-[var(--color-border)] text-[var(--color-muted-foreground)]" : "bg-[var(--color-arena)] text-white shadow-[var(--shadow-arena)]",
          )}
        >
          {value === "H" ? "1" : value === "A" ? "2" : value === "D" ? "X" : "·"}
        </span>
        <TeamPole team={away} align="end" size={s.crest} nameClass={s.name} state={state("A")} />
      </div>
      <div className={cn("grid grid-cols-3", s.gap)}>
        {(
          [
            ["H", "1", `Gana ${home.short ?? "local"}`],
            ["D", "X", "Empate"],
            ["A", "2", `Gana ${away.short ?? "visita"}`],
          ] as const
        ).map(([o, digit, sub]) => {
          const active = value === o;
          return (
            <button
              key={o}
              type="button"
              disabled={disabled}
              onClick={() => onChange(o)}
              aria-pressed={active}
              className={cn(
                "relative flex flex-col items-center gap-0.5 overflow-hidden rounded-lg border transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50",
                s.cell,
                active
                  ? "-translate-y-0.5 border-[var(--color-arena)] bg-[var(--color-arena)] text-white shadow-[var(--shadow-arena)]"
                  : "border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-muted-foreground)] hover:-translate-y-0.5 hover:border-[var(--color-arena)]/50 hover:text-[var(--color-foreground)]",
              )}
            >
              {active && <span aria-hidden className="halftone pointer-events-none absolute inset-0 opacity-[0.12]" />}
              <span className={cn("relative font-display leading-none tracking-tight", s.digit)}>{digit}</span>
              <span className={cn("relative max-w-full truncate font-mono uppercase", s.sub)}>{sub}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TeamPole({
  team,
  align,
  state = "idle",
  size,
  nameClass,
}: {
  team: PickTeam;
  align: "start" | "end";
  state?: "idle" | "win" | "tie" | "lose";
  size: number;
  nameClass: string;
}) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2 transition-all duration-200", align === "end" && "flex-row-reverse text-right", state === "lose" && "opacity-35 saturate-50")}>
      <span className={cn("inline-flex shrink-0 rounded-full leading-none transition-all duration-200", state === "win" && "ring-2 ring-[var(--color-arena)] ring-offset-2 ring-offset-[var(--color-surface)]")}>
        <Crest name={team.name} crestPath={team.crest} color={team.color} size={size} />
      </span>
      <span className={cn("truncate font-display tracking-tight transition-colors", nameClass, state === "win" ? "text-[var(--color-arena)]" : "text-[var(--color-foreground)]")}>{team.name}</span>
    </div>
  );
}
