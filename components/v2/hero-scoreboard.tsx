"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Lock } from "lucide-react";
import { SaveStatus } from "@/components/v2/save-status";
import { Crest } from "@/components/v2/crest";
import { GoalStepper } from "@/components/v2/goal-stepper";
import { useLiveRows } from "@/components/v2/use-live";
import { useMyPicks } from "@/components/v2/use-picks";
import { WinnerPicker, type PickTeam } from "@/components/v2/winner-picker";
import { Button } from "@/components/ui/button";
import type { Pick } from "@/lib/v2/pick-queue";
import { scorePick, type Mode, type Outcome } from "@/lib/scoring/quiniela";
import { cn } from "@/lib/utils";

export type HeroMatch = {
  id: number;
  kickoffAt: string;
  closesAt: string;
  status: string;
  minute: number | null;
  score: { home: number; away: number } | null;
  roundSlug: string;
  roundName: string;
  leg: number | null;
  home: PickTeam;
  away: PickTeam;
  pick: { home: number | null; away: number | null; outcome: Outcome | null } | null;
};

const LABEL = { H: "Local", D: "Empate", A: "Visita" } as const;
const labelOf = (p: Pick | null) => (!p ? null : p.outcome ? LABEL[p.outcome] : `${p.home}-${p.away}`);

/** Cuenta atrás: por segundos solo el último día, que es cuando importa. */
function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState(() => Date.now());
  const left = Date.parse(to) - now;
  const fast = left < 86_400_000;
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), fast ? 1000 : 30_000);
    return () => clearInterval(t);
  }, [fast]);
  const s = Math.max(0, Math.floor(left / 1000));
  const two = (n: number) => String(n).padStart(2, "0");
  const days = Math.floor(s / 86400);
  return (
    <span suppressHydrationWarning className={cn("font-display text-2xl tabular", left < 3_600_000 && "text-[var(--color-arena)]")}>
      {fast ? `${two(Math.floor(s / 3600))}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}` : days === 1 ? "1 día" : `${days} días`}
    </span>
  );
}

/**
 * Lo primero de la quiniela: el partido que toca, en grande, y se pronostica
 * aquí mismo. La tira de abajo cambia de partido sin salir de la pantalla.
 */
export function HeroScoreboard({ matches: initial, liveUrl, mode, tz, poolId }: { matches: HeroMatch[]; liveUrl: string | null; mode: Mode; tz: string; poolId: number }) {
  const matches = useLiveRows(initial, liveUrl);
  const { picks, set, status } = useMyPicks(poolId, matches);
  // Primero lo que está en juego; si no, lo primero que me falta.
  const [chosen, setChosen] = useState(() => (initial.find((m) => m.status === "live") ?? initial.find((m) => !m.pick) ?? initial[0])?.id);
  const m = matches.find((x) => x.id === chosen) ?? matches[0];
  if (!m) return null;

  const pick = picks[m.id];
  const live = m.status === "live";
  const open = !live && m.status === "scheduled" && Date.parse(m.closesAt) > Date.now() && status[m.id] !== "closed";
  const res = pick && m.score ? scorePick(mode, pick.outcome ? { outcome: pick.outcome } : { home: pick.home!, away: pick.away! }, m.score) : null;
  const when = new Intl.DateTimeFormat("es-MX", { timeZone: tz, weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }).format(new Date(m.kickoffAt));
  const missing = matches.filter((x) => x.status === "scheduled" && !picks[x.id]).length;
  const round = `/quinielas/${poolId}/jornada/${m.roundSlug}`;

  return (
    <section
      data-tutorial-id="v2-hero"
      aria-label={live ? "Partido en vivo" : "Próximo partido"}
      className={cn("plate overflow-hidden rounded-3xl", live && "ring-2 ring-[var(--color-arena)]")}
      style={{ "--h": m.home.color, "--a": m.away.color, "--plate": "62%" } as React.CSSProperties}
    >
      <div key={m.id} className="grid gap-5 p-5 sm:p-8">
        <header className="flex min-h-8 items-center justify-between gap-3">
          <p className="text-sm sm:text-base">
            {live ? (
              <span className="flex items-center gap-2 font-semibold">
                <span className="size-2.5 animate-pulse rounded-full bg-[var(--color-arena)]" /> En vivo{m.minute ? ` · ${m.minute}'` : ""}
              </span>
            ) : (
              <>
                <span className="block font-semibold">
                  {m.roundName}
                  {m.leg ? ` · ${m.leg === 1 ? "Ida" : "Vuelta"}` : ""}
                </span>
                <span className="block text-[var(--color-foreground)]/75 first-letter:uppercase">{when}</span>
              </>
            )}
          </p>
          {open && (
            <p className="text-right text-sm">
              <span className="block text-[var(--color-foreground)]/75">Cierra en</span>
              <Countdown to={m.closesAt} />
            </p>
          )}
        </header>

        {open && mode === "solo_ganador" ? (
          <WinnerPicker big home={m.home} away={m.away} value={pick?.outcome ?? null} onChange={(o) => set(m.id, { home: null, away: null, outcome: o })} />
        ) : (
          <div className="stagger grid grid-cols-[1fr_auto_1fr] items-start gap-2 sm:gap-6">
            {(["home", "away"] as const).map((side) => (
              <div key={side} className={cn("grid min-w-0 justify-items-center gap-3 text-center", side === "away" && "order-3")}>
                <Crest name={m[side].name} crestPath={m[side].crest} color={m[side].color} size={104} className="size-24! drop-shadow-xl sm:size-28!" />
                <span className="grid min-h-[2em] place-items-center text-balance break-words font-display text-2xl sm:text-3xl">{m[side].name}</span>
                {open && (
                  <GoalStepper
                    value={pick?.[side] ?? null}
                    label={`goles de ${m[side].name}`}
                    onChange={(v) => set(m.id, { home: pick?.home ?? 0, away: pick?.away ?? 0, [side]: v, outcome: null } as Pick)}
                  />
                )}
              </div>
            ))}
            <span className="order-2 self-center font-display tabular">
              {live ? (
                <span key={`${m.score?.home}-${m.score?.away}`} className="pop block text-7xl sm:text-8xl">
                  {m.score?.home ?? 0}-{m.score?.away ?? 0}
                </span>
              ) : null}
            </span>
          </div>
        )}

        <footer className="flex min-h-11 flex-wrap items-center justify-between gap-3">
          {open ? (
            status[m.id] ? (
              <SaveStatus status={status[m.id]} className="text-[var(--color-foreground)]" />
            ) : (
              <span className="text-sm text-[var(--color-foreground)]/75">{pick ? "Puedes cambiarlo hasta que cierre" : "¿Cómo queda?"}</span>
            )
          ) : (
            <span className="flex items-center gap-2 text-sm">
              {!live && <Lock className="size-4" />}
              {pick ? (
                <>
                  Pusiste <b className="font-display text-xl tabular">{labelOf(pick)}</b>
                </>
              ) : (
                "No pronosticaste este partido"
              )}
              {res && <b className="rounded-full bg-[var(--color-foreground)] px-2.5 py-0.5 text-[var(--color-bg)] tabular">+{res.points}</b>}
            </span>
          )}
          <Button asChild variant={missing ? "default" : "ghost"}>
            <Link href={missing ? `${round}/paso-a-paso` : round}>
              {missing ? "Pronosticar todos" : "Ver la jornada"} <ArrowRight />
            </Link>
          </Button>
        </footer>
      </div>

      {matches.length > 1 && (
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto bg-[var(--color-bg)]/45 p-2">
          {matches.map((x) => {
            const on = x.id === m.id;
            const label = x.status === "live" ? `${x.score?.home ?? 0}-${x.score?.away ?? 0}` : labelOf(picks[x.id]);
            return (
              <button
                key={x.id}
                type="button"
                aria-pressed={on}
                aria-label={`${x.home.name} contra ${x.away.name}${label ? `, ${label}` : ", sin pronosticar"}`}
                onClick={() => setChosen(x.id)}
                className={cn("press flex h-14 min-w-31 flex-1 items-center justify-center gap-2 rounded-2xl px-3", on ? "bg-[var(--color-foreground)]/18" : "hover:bg-[var(--color-foreground)]/8")}
              >
                <Crest name={x.home.name} crestPath={x.home.crest} color={x.home.color} size={28} />
                <span className={cn("grid min-w-6 place-items-center whitespace-nowrap font-display text-lg tabular", x.status === "live" && "text-[var(--color-arena)]")}>
                  {!label ? <span className="size-1.5 rounded-full bg-[var(--color-arena)]" /> : x.status !== "live" && picks[x.id]?.outcome ? <Check className="size-4" strokeWidth={3} /> : label}
                </span>
                <Crest name={x.away.name} crestPath={x.away.crest} color={x.away.color} size={28} />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
