"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Crest } from "@/components/v2/crest";
import { GoalStepper } from "@/components/v2/goal-stepper";
import { POINTS, scorePick, type Score, type Tier } from "@/lib/scoring/quiniela";
import { cn } from "@/lib/utils";

export type PlayTeam = { name: string; crest: string | null; color: string | null };
const plate = (home: PlayTeam, away: PlayTeam, strength: string) => ({ "--h": home.color, "--a": away.color, "--plate": strength }) as React.CSSProperties;

/** Portada: el próximo partido real, y se pronostica sin cuenta para probar cómo se siente. */
export function HeroPlay({ home, away, when, round }: { home: PlayTeam; away: PlayTeam; when: string; round: string }) {
  const [pick, setPick] = useState<Score | null>(null);
  return (
    <section aria-label="Prueba a pronosticar" className="plate grid gap-6 rounded-3xl p-5 sm:p-7" style={plate(home, away, "66%")}>
      <p className="text-center text-sm">
        <span className="block font-semibold">{round}</span>
        <span className="block text-[var(--color-foreground)]/75 first-letter:uppercase">{when}</span>
      </p>
      <div className="grid grid-cols-2 gap-2">
        {(["home", "away"] as const).map((side) => {
          const t = side === "home" ? home : away;
          return (
            <div key={side} className="grid min-w-0 justify-items-center gap-3 text-center">
              <Crest name={t.name} crestPath={t.crest} color={t.color} size={128} priority className="size-24! drop-shadow-xl sm:size-32!" />
              <span className="grid min-h-[2em] place-items-center text-balance break-words font-display text-2xl sm:text-3xl">{t.name}</span>
              <GoalStepper value={pick?.[side] ?? null} label={`goles de ${t.name}`} onChange={(v) => setPick({ home: pick?.home ?? 0, away: pick?.away ?? 0, [side]: v })} />
            </div>
          );
        })}
      </div>
      <div className="flex min-h-11 items-center justify-center" aria-live="polite">
        {pick ? (
          <Button asChild variant="secondary" className="pop bg-[var(--color-foreground)] text-[var(--color-bg)] hover:bg-[var(--color-foreground)]/90">
            <Link href="/quinielas/nueva">
              ¿{pick.home}-{pick.away}? Reta a tus amigos <ArrowRight />
            </Link>
          </Button>
        ) : (
          <p className="text-sm">¿Cómo queda? Pon tu marcador</p>
        )}
      </div>
    </section>
  );
}

const PLAYERS: { name: string; base: number; pick: Score }[] = [
  { name: "Toño", base: 15, pick: { home: 0, away: 2 } },
  { name: "Moni", base: 14, pick: { home: 1, away: 1 } },
  { name: "Tú", base: 12, pick: { home: 2, away: 1 } },
  { name: "Pau", base: 11, pick: { home: 3, away: 1 } },
];
const RULES: { tier: Tier; label: string }[] = [
  { tier: "exact", label: "Marcador exacto" },
  { tier: "outcome_team", label: "Ganador y los goles de un equipo" },
  { tier: "outcome", label: "Solo el ganador o el empate" },
  { tier: "team", label: "Solo los goles de un equipo" },
];

/**
 * El producto explicado jugando: el visitante mete los goles y ve cómo se
 * mueve el ranking. Usa la misma función de puntos que la app.
 */
export function LiveDemo({ home, away }: { home: PlayTeam; away: PlayTeam }) {
  const [score, setScore] = useState<Score>({ home: 1, away: 0 });
  const rows = PLAYERS.map((p) => {
    const scored = scorePick("marcador", p.pick, score);
    return { ...p, tier: scored?.tier ?? null, gain: scored?.points ?? 0, total: p.base + (scored?.points ?? 0) };
  });
  const order = [...rows].sort((a, b) => b.total - a.total || PLAYERS.indexOf(PLAYERS.find((p) => p.name === a.name)!) - PLAYERS.indexOf(PLAYERS.find((p) => p.name === b.name)!)).map((r) => r.name);
  const me = rows.find((r) => r.name === "Tú")!;
  const goal = (side: "home" | "away") => setScore((s) => ({ ...s, [side]: s[side] + 1 }));
  const full = score.home + score.away >= 7;

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_1.1fr]">
      <div className="plate grid content-evenly gap-6 rounded-3xl p-5 sm:p-7" style={plate(home, away, "60%")}>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <Crest name={home.name} crestPath={home.crest} color={home.color} size={128} className="size-20! justify-self-center drop-shadow-xl sm:size-28! lg:size-36!" />
          <span key={`${score.home}-${score.away}`} aria-live="polite" className="pop whitespace-nowrap font-display text-7xl tabular sm:text-9xl">
            {score.home}-{score.away}
          </span>
          <Crest name={away.name} crestPath={away.crest} color={away.color} size={128} className="size-20! justify-self-center drop-shadow-xl sm:size-28! lg:size-36!" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {([["home", home], ["away", away]] as const).map(([side, t]) => (
            <button
              key={side}
              type="button"
              disabled={full}
              onClick={() => goal(side)}
              className="club press min-h-13 rounded-xl bg-[var(--club)] px-3 py-2 font-semibold text-[var(--club-ink)] disabled:opacity-40"
              style={{ "--c": t.color } as React.CSSProperties}
            >
              Gol de {t.name}
            </button>
          ))}
          <button type="button" onClick={() => setScore({ home: 0, away: 0 })} className="press col-span-2 flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold hover:bg-[var(--color-foreground)]/10">
            <RotateCcw className="size-4" /> Volver al 0-0
          </button>
        </div>
      </div>

      <div className="grid content-start gap-3 rounded-3xl bg-[var(--color-surface)] p-3 sm:p-4">
        {/* Filas fijas en el DOM; se mueven con transform para que el adelantamiento se vea. */}
        <ol aria-label="Ranking de ejemplo" className="relative h-60">
          {rows.map((r) => (
            <li
              key={r.name}
              className={cn(
                "absolute inset-x-0 top-0 flex h-14 items-center gap-3 rounded-xl px-4 transition-transform duration-500 ease-drawer motion-reduce:transition-none",
                r.name === "Tú" && "z-10 bg-[var(--color-foreground)] text-[var(--color-bg)]",
              )}
              style={{ transform: `translateY(${order.indexOf(r.name) * 3.75}rem)` }}
            >
              <span className="w-5 font-display text-2xl tabular">{order.indexOf(r.name) + 1}</span>
              <span className="min-w-0 flex-1">
                <b className="font-semibold">{r.name}</b> <span className="ml-1 text-sm opacity-70">puso {r.pick.home}-{r.pick.away}</span>
              </span>
              {r.gain > 0 && <span key={r.gain} className="pop text-sm font-semibold">+{r.gain}</span>}
              <span className="w-9 text-right font-display text-3xl tabular">{r.total}</span>
            </li>
          ))}
        </ol>
        <ul className="grid gap-1 border-t border-[var(--color-border)] pt-3">
          {RULES.map((r) => (
            <li key={r.tier} className={cn("flex items-center justify-between gap-3 rounded-lg px-4 py-1.5 text-sm transition-colors duration-200", me.tier === r.tier ? "bg-[var(--color-brand)] font-semibold text-white" : "text-[var(--color-muted-foreground)]")}>
              {r.label} <span className="font-display text-xl tabular">+{POINTS[r.tier]}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
