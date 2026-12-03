"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { ScoreStepper } from "@/components/forms/score-stepper";
import { TutorialConfetti } from "@/components/tutorial/confetti";
import { Mascot } from "@/components/v2/mascot";
import { Crest } from "@/components/v2/crest";
import { WinnerPicker } from "@/components/v2/winner-picker";
import { Button } from "@/components/ui/button";
import type { Mode, Outcome } from "@/lib/scoring/quiniela";
import { cn } from "@/lib/utils";
import { savePicksAction } from "../../../../actions";
import type { MatchRow } from "../picks-form";

type Draft = { home: number; away: number; outcome: Outcome | null };

/**
 * Un partido por pantalla con autoguardado (debounce 700 ms). Cada guardado
 * es un upsert idempotente de un solo partido: mismo camino que el formulario.
 */
export function StepTour({ poolId, mode, tz, rows, roundName, back }: { poolId: number; mode: Mode; tz: string; rows: MatchRow[]; roundName: string; back: string }) {
  const [i, setI] = useState(() => Math.max(0, rows.findIndex((r) => !r.pick)));
  const [dir, setDir] = useState<"left" | "right">("right");
  const [drafts, setDrafts] = useState<Record<number, Draft>>(() =>
    Object.fromEntries(rows.map((r) => [r.id, { home: r.pick?.home ?? 0, away: r.pick?.away ?? 0, outcome: r.pick?.outcome ?? null }])),
  );
  const [saved, setSaved] = useState<Set<number>>(() => new Set(rows.filter((r) => r.pick).map((r) => r.id)));
  const [flash, setFlash] = useState(0);
  const [finished, setFinished] = useState(false);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const fmt = new Intl.DateTimeFormat("es-MX", { timeZone: tz, weekday: "long", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  const persist = useCallback(
    (id: number, d: Draft) => {
      clearTimeout(timers.current.get(id));
      timers.current.set(
        id,
        setTimeout(async () => {
          const pick = mode === "marcador" ? { matchId: id, home: d.home, away: d.away } : d.outcome ? { matchId: id, outcome: d.outcome } : null;
          if (!pick) return;
          const r = await savePicksAction(poolId, [pick]).catch(() => null);
          if (r && !r.error) {
            setSaved((s) => new Set(s).add(id));
            setFlash((f) => f + 1);
            navigator.vibrate?.(10);
          }
        }, 700),
      );
    },
    [mode, poolId],
  );

  const change = (patch: Partial<Draft>) => {
    const id = rows[i].id;
    const d = { ...drafts[id], ...patch };
    setDrafts((all) => ({ ...all, [id]: d }));
    persist(id, d);
  };

  const go = useCallback(
    (to: number) => {
      if (to >= rows.length) return setFinished(true);
      if (to < 0) return;
      setDir(to > i ? "right" : "left");
      setI(to);
    },
    [i, rows.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, i]);

  // En marcador, "siguiente" también confirma el 0-0 inicial si no se tocó.
  const next = () => {
    const r = rows[i];
    if (mode === "marcador" && !saved.has(r.id)) persist(r.id, drafts[r.id]);
    go(i + 1);
  };

  if (finished) {
    return (
      <div className="grid min-h-[60dvh] place-items-center text-center">
        <TutorialConfetti onDone={() => undefined} />
        <div className="grid justify-items-center gap-4">
          <Mascot idle halo className="h-48" />
          <h1 className="font-display text-5xl tracking-tight">¡Jornada lista!</h1>
          <p className="font-editorial italic text-[var(--color-muted-foreground)]">
            {saved.size} de {rows.length} partidos pronosticados. Puedes cambiarlos hasta que cierre cada uno.
          </p>
          <Button asChild size="lg">
            <Link href={back}>Ver la jornada</Link>
          </Button>
        </div>
      </div>
    );
  }

  const r = rows[i];
  const d = drafts[r.id];
  const neighbor = (k: number) => rows[k] && `${rows[k].home.name} – ${rows[k].away.name}`;

  return (
    <div className="grid gap-5">
      <div className="sticky top-14 z-10 -mx-4 grid gap-2 border-b border-[var(--color-border)] bg-[color-mix(in_oklch,var(--color-bg)_90%,transparent)] px-4 py-3 backdrop-blur-md lg:top-16 lg:mx-0 lg:rounded-xl lg:border">
        <div className="flex items-center justify-between gap-2">
          <Link href={back} aria-label="Salir del paso a paso" className="grid size-8 place-items-center rounded-md border border-[var(--color-border)] text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]">
            <X className="size-4" />
          </Link>
          <p className="font-mono text-[0.62rem] uppercase tracking-[0.24em] text-[var(--color-muted-foreground)]">
            {roundName} · {i + 1}/{rows.length}
          </p>
          <span className="font-mono text-[0.62rem] uppercase tracking-[0.2em] text-[var(--color-arena)]">{saved.size} listos</span>
        </div>
        <div className="flex gap-1" aria-hidden>
          {rows.map((x, k) => (
            <span key={x.id} className={cn("h-1 flex-1 rounded-full transition-colors", k === i ? "bg-[var(--color-arena)]" : saved.has(x.id) ? "bg-[color-mix(in_oklch,var(--color-arena)_45%,transparent)]" : "bg-[var(--color-surface-2)]")} />
          ))}
        </div>
      </div>

      {/* "Ruleta": el partido anterior y el siguiente, inclinados y difuminados. */}
      <p aria-hidden className="h-5 truncate text-center font-display text-sm text-[var(--color-muted-foreground)] opacity-50 blur-[0.5px] [transform:perspective(400px)_rotateX(35deg)]">
        {neighbor(i - 1)}
      </p>

      <article key={r.id} className={cn("relative grid gap-6 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-elev-2)] sm:p-8", dir === "right" ? "tour-slide-right" : "tour-slide-left")}>
        <div className="spotlight pointer-events-none absolute inset-0 opacity-50" aria-hidden />
        <p className="relative text-center font-mono text-[0.62rem] uppercase tracking-[0.24em] text-[var(--color-muted-foreground)]">
          {fmt.format(new Date(r.kickoffAt))}
          {r.leg ? ` · ${r.leg === 1 ? "Ida" : "Vuelta"}` : ""}
        </p>
        {mode === "solo_ganador" ? (
          <WinnerPicker variant="tour" home={r.home} away={r.away} value={d.outcome} onChange={(o) => change({ outcome: o })} />
        ) : (
          <div className="relative grid gap-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col items-center gap-3">
                <Crest name={r.home.name} crestPath={r.home.crest} color={r.home.color} size={72} />
                <p className="truncate text-center font-display text-lg tracking-tight sm:text-xl">{r.home.name}</p>
                <ScoreStepper value={d.home} onChange={(v) => change({ home: v })} max={30} ariaLabel={`Goles ${r.home.name}`} />
              </div>
              <div className="flex flex-col items-center gap-3">
                <Crest name={r.away.name} crestPath={r.away.crest} color={r.away.color} size={72} />
                <p className="truncate text-center font-display text-lg tracking-tight sm:text-xl">{r.away.name}</p>
                <ScoreStepper value={d.away} onChange={(v) => change({ away: v })} max={30} ariaLabel={`Goles ${r.away.name}`} />
              </div>
            </div>
          </div>
        )}
      </article>

      <p aria-hidden className="h-5 truncate text-center font-display text-sm text-[var(--color-muted-foreground)] opacity-50 blur-[0.5px] [transform:perspective(400px)_rotateX(-35deg)]">
        {neighbor(i + 1)}
      </p>

      <div className="grid grid-cols-[auto_1fr] gap-3">
        <Button type="button" variant="outline" size="lg" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Anterior">
          <ChevronLeft className="size-5" />
        </Button>
        <Button type="button" size="lg" className="h-12 font-display text-lg uppercase tracking-[0.12em]" onClick={next} disabled={mode === "solo_ganador" && !d.outcome}>
          {i === rows.length - 1 ? "Terminar" : "Siguiente"} <ChevronRight className="size-5" />
        </Button>
      </div>

      {flash > 0 && (
        <p key={flash} className="tour-save-toast fixed bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] left-4 z-40 flex items-center gap-2 rounded-full border border-[var(--color-arena)]/40 bg-[var(--color-surface)] px-3 py-1.5 font-mono text-[0.62rem] uppercase tracking-[0.2em] shadow-[var(--shadow-elev-2)] lg:bottom-6">
          <Check className="size-3.5 text-[var(--color-arena)]" /> Guardado
        </p>
      )}
    </div>
  );
}
