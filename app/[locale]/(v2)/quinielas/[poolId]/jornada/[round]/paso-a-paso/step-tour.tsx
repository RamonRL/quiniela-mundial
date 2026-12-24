"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, X } from "lucide-react";
import { TutorialConfetti } from "@/components/tutorial/confetti";
import { Crest } from "@/components/v2/crest";
import { GoalWheel } from "@/components/v2/goal-wheel";
import { Mascot } from "@/components/v2/mascot";
import { SaveStatus } from "@/components/v2/save-status";
import { useMyPicks } from "@/components/v2/use-picks";
import { WinnerPicker } from "@/components/v2/winner-picker";
import { Button } from "@/components/ui/button";
import type { Pick } from "@/lib/v2/pick-queue";
import type { Mode, Outcome } from "@/lib/scoring/quiniela";
import { cn } from "@/lib/utils";
import type { MatchRow } from "../picks-form";

const LABEL = { H: "Gana local", D: "Empate", A: "Gana visita" } as const;

/**
 * Paso a paso: un partido a pantalla completa, bañada en los colores de los dos
 * clubes. Se avanza con el botón, deslizando o con las flechas del teclado.
 */
export function StepTour({ poolId, mode, tz, rows, roundName, back }: { poolId: number; mode: Mode; tz: string; rows: MatchRow[]; roundName: string; back: string }) {
  const { picks, set, overall } = useMyPicks(poolId, rows);
  const [at, setAt] = useState(() => Math.max(0, rows.findIndex((r) => !r.pick)));
  const [dir, setDir] = useState<"step-next" | "step-prev" | "">("");
  const advance = useRef<ReturnType<typeof setTimeout>>(undefined);
  const finished = at >= rows.length;
  const row = rows[Math.min(at, rows.length - 1)];
  const pick = picks[row.id];

  const go = useCallback(
    (to: number, animate = true) => {
      clearTimeout(advance.current);
      if (to < 0 || to > rows.length) return;
      setDir(!animate ? "" : to > at ? "step-next" : "step-prev");
      setAt(to);
    },
    [at, rows.length],
  );
  useEffect(() => () => clearTimeout(advance.current), []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") go(at + (e.key === "ArrowRight" ? 1 : -1), false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [at, go]);

  if (finished) return <Finish rows={rows} picks={picks} roundName={roundName} back={back} poolId={poolId} onEdit={(i) => go(i)} />;

  const when = new Intl.DateTimeFormat("es-MX", { timeZone: tz, weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }).format(new Date(row.kickoffAt));
  return (
    <div className="plate flex min-h-dvh flex-col overflow-hidden transition-[background] duration-300" style={{ "--h": row.home.color, "--a": row.away.color, "--plate": "62%" } as React.CSSProperties}>
      <header className="mx-auto grid w-full max-w-2xl gap-3 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <div className="flex gap-1">
          {rows.map((r, i) => (
            <button key={r.id} type="button" onClick={() => go(i)} aria-label={`Partido ${i + 1}: ${r.home.name} contra ${r.away.name}`} aria-current={i === at ? "step" : undefined} className="flex h-6 flex-1 items-center">
              <span className={cn("h-1.5 w-full rounded-full transition-colors duration-300", i === at ? "bg-[var(--color-foreground)]" : picks[r.id] ? "bg-[var(--color-foreground)]/55" : "bg-[var(--color-foreground)]/18")} />
            </button>
          ))}
        </div>
        <div className="flex h-11 items-center justify-between gap-3">
          <Link href={back} aria-label="Salir del paso a paso" className="press -ml-2 grid size-11 place-items-center rounded-full hover:bg-[var(--color-foreground)]/10">
            <X className="size-6" />
          </Link>
          <p className="text-sm tabular">
            {roundName} · {at + 1} de {rows.length}
          </p>
          <span className="grid min-w-11 justify-items-end">
            <SaveStatus status={overall} className="[&]:text-xs text-[var(--color-foreground)]/80" />
          </span>
        </div>
      </header>

      <Swipe key={row.id} className={dir} canPrev={at > 0} onSwipe={(d) => go(at + d)}>
        <p className="text-center first-letter:uppercase text-[var(--color-foreground)]/80">
          {when}
          {row.leg ? ` · ${row.leg === 1 ? "Ida" : "Vuelta"}` : ""}
        </p>
        {mode === "solo_ganador" ? (
          <WinnerPicker
            big
            home={row.home}
            away={row.away}
            value={pick?.outcome ?? null}
            onChange={(o) => {
              set(row.id, { home: null, away: null, outcome: o });
              // Elegido: pasa solo al siguiente, con un respiro para verlo marcado.
              clearTimeout(advance.current);
              advance.current = setTimeout(() => go(at + 1), 480);
            }}
          />
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {(["home", "away"] as const).map((side) => (
              <div key={side} className="grid min-w-0 content-start justify-items-center gap-3">
                <Crest name={row[side].name} crestPath={row[side].crest} color={row[side].color} size={104} className="drop-shadow-xl" />
                <h2 className="grid min-h-[2.1em] place-items-center text-balance break-words text-center font-display text-2xl !leading-none sm:text-3xl">{row[side].name}</h2>
                <GoalWheel value={pick?.[side] ?? null} label={`Goles de ${row[side].name}`} onChange={(v) => set(row.id, { home: pick?.home ?? 0, away: pick?.away ?? 0, [side]: v, outcome: null } as Pick)} />
              </div>
            ))}
          </div>
        )}
      </Swipe>

      <footer className="mx-auto flex w-full max-w-2xl gap-3 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        <Button type="button" variant="ghost" size="lg" className="w-14 px-0" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Partido anterior">
          <ChevronLeft className="!size-6" />
        </Button>
        {pick ? (
          <Button type="button" size="lg" className="flex-1 bg-[var(--color-foreground)] text-[var(--color-bg)] hover:bg-[var(--color-foreground)]/90" onClick={() => go(at + 1)}>
            {at === rows.length - 1 ? "Terminar" : "Siguiente"} <ArrowRight />
          </Button>
        ) : (
          <Button type="button" variant="ghost" size="lg" className="flex-1" onClick={() => go(at + 1)}>
            Saltar este partido
          </Button>
        )}
      </footer>
    </div>
  );
}

/** Deslizar en horizontal: sigue al dedo, cuenta la velocidad y frena en el borde. */
function Swipe({ children, className, canPrev, onSwipe }: { children: React.ReactNode; className: string; canPrev: boolean; onSwipe: (dir: 1 | -1) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; t: number; on: boolean; id: number } | null>(null);
  const move = (dx: number, animate: boolean) => {
    el.current!.style.transition = animate ? "transform 260ms var(--ease-snap)" : "none";
    el.current!.style.transform = dx ? `translateX(${dx}px) rotate(${dx * 0.018}deg)` : "";
  };
  return (
    <div
      ref={el}
      className={cn("mx-auto grid w-full max-w-2xl flex-1 touch-pan-y content-center gap-6 px-4 py-4", className)}
      onPointerDown={(e) => {
        if (!drag.current && e.pointerType !== "mouse") drag.current = { x: e.clientX, y: e.clientY, t: Date.now(), on: false, id: e.pointerId };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const dx = e.clientX - d.x;
        if (!d.on) {
          if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
          d.on = true;
          el.current!.setPointerCapture(e.pointerId);
        }
        move(dx > 0 && !canPrev ? dx / 6 : dx, false);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (!d?.on) return;
        const dx = e.clientX - d.x;
        const far = Math.abs(dx) > 90 || (Math.abs(dx) > 24 && Math.abs(dx) / (Date.now() - d.t) > 0.4);
        if (far && (dx < 0 || canPrev)) onSwipe(dx < 0 ? 1 : -1);
        else move(0, true);
      }}
      onPointerCancel={() => {
        drag.current = null;
        move(0, true);
      }}
    >
      {children}
    </div>
  );
}

function Finish({ rows, picks, roundName, back, poolId, onEdit }: { rows: MatchRow[]; picks: Record<number, Pick | null>; roundName: string; back: string; poolId: number; onEdit: (i: number) => void }) {
  const missing = rows.filter((r) => !picks[r.id]).length;
  const [party, setParty] = useState(missing === 0);
  return (
    <div className="mx-auto grid min-h-dvh w-full max-w-lg content-center gap-6 px-4 py-[calc(env(safe-area-inset-top)+1.5rem)]">
      {party && <TutorialConfetti onDone={() => setParty(false)} />}
      <div className="pop flex items-end gap-4">
        <Mascot idle className="h-36 shrink-0" />
        <div className="grid gap-2 pb-2">
          <h1 className="text-balance font-display text-5xl">{missing ? `Te faltan ${missing}` : "¡Todo listo!"}</h1>
          <p className="text-[var(--color-muted-foreground)]">{missing ? "Toca un partido para completarlo." : `${roundName} pronosticada. Puedes cambiar cualquier partido hasta que cierre.`}</p>
        </div>
      </div>
      <ul className="grid gap-1.5">
        {rows.map((r, i) => {
          const p = picks[r.id];
          return (
            <li key={r.id} className="stagger" style={{ "--i": i } as React.CSSProperties}>
              <button type="button" onClick={() => onEdit(i)} className="plate press grid h-14 w-full grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl px-3" style={{ "--h": r.home.color, "--a": r.away.color, "--plate": p ? "44%" : "14%" } as React.CSSProperties}>
                <Side team={r.home} dim={p?.outcome === "A"} />
                <span className="font-display text-2xl tabular">{!p ? <span className="text-base text-[var(--color-arena)]">Falta</span> : p.outcome ? <span className="text-base">{LABEL[p.outcome as Outcome]}</span> : `${p.home}-${p.away}`}</span>
                <Side team={r.away} dim={p?.outcome === "H"} end />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="grid gap-2">
        {missing > 0 && (
          <Button size="lg" onClick={() => onEdit(rows.findIndex((r) => !picks[r.id]))}>
            {missing === 1 ? "Completar el que falta" : "Completar los que faltan"}
          </Button>
        )}
        <Button asChild size="lg" variant={missing ? "ghost" : "default"}>
          <Link href={`/quinielas/${poolId}`}>Ir a mi quiniela</Link>
        </Button>
        {!missing && (
          <Button asChild size="lg" variant="ghost">
            <Link href={back}>Repasar en lista</Link>
          </Button>
        )}
      </div>
    </div>
  );
}

function Side({ team, dim, end = false }: { team: MatchRow["home"]; dim?: boolean; end?: boolean }) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2", end && "flex-row-reverse text-right", dim && "opacity-50")}>
      <Crest name={team.name} crestPath={team.crest} color={team.color} size={30} />
      <span className="truncate text-sm font-medium">{team.short ?? team.name}</span>
    </span>
  );
}
