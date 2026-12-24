"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Check, ChevronDown, CloudOff, Copy, Loader2, Lock, Timer, Zap } from "lucide-react";
import { toast } from "sonner";
import { Crest } from "@/components/v2/crest";
import { GoalStepper } from "@/components/v2/goal-stepper";
import { useLiveRows } from "@/components/v2/use-live";
import { useMyPicks } from "@/components/v2/use-picks";
import { WinnerPicker, type PickTeam } from "@/components/v2/winner-picker";
import { Button } from "@/components/ui/button";
import type { Pick, PickStatus } from "@/lib/v2/pick-queue";
import { scorePick, type Mode, type Outcome } from "@/lib/scoring/quiniela";
import { cn } from "@/lib/utils";
import { importPicksAction } from "../../../actions";

export type MatchRow = {
  id: number;
  kickoffAt: string;
  closesAt: string;
  status: string;
  leg: number | null;
  minute: number | null;
  score: { home: number; away: number } | null;
  home: PickTeam;
  away: PickTeam;
  pick: { home: number | null; away: number | null; outcome: Outcome | null } | null;
  /** Pronósticos del resto del grupo (solo llegan si el partido ya cerró). */
  others: { name: string; home: number | null; away: number | null; outcome: Outcome | null }[];
};

export type ImportFrom = { poolId: number; name: string; count: number } | null;

const OUTCOME_LABEL = { H: "Local", D: "Empate", A: "Visita" } as const;
const sideOf = (h: number, a: number): Outcome => (h > a ? "H" : h < a ? "A" : "D");

/** Reloj que avanza cada `ms` (cuentas atrás y cierres sin recargar). */
function useNow(ms = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

function closesIn(ms: number) {
  const m = Math.max(1, Math.floor(ms / 60_000));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} h ${m % 60} min`;
  return `${Math.floor(h / 24)} días`;
}

/** Aviso discreto de guardado: nunca tapa ni bloquea. */
export function SaveStatus({ status, className }: { status: PickStatus | null; className?: string }) {
  const s = status && { saving: [Loader2, "Guardando"], saved: [Check, "Guardado"], retry: [CloudOff, "Sin conexión, reintentando"], closed: [Lock, "Cerrado"] }[status];
  if (!s) return null;
  const Icon = s[0] as typeof Check;
  return (
    <span role="status" className={cn("flex items-center gap-1.5 whitespace-nowrap text-sm", status === "retry" ? "text-[var(--color-warning)]" : "text-[var(--color-muted-foreground)]", className)}>
      <Icon key={status} className={cn("size-4", status === "saving" ? "animate-spin" : "pop", status === "saved" && "text-[var(--color-success)]")} />
      {s[1] as string}
    </span>
  );
}

export function PicksForm({
  poolId,
  mode,
  tz,
  rows: initialRows,
  liveUrl,
  importFrom,
  stepsHref,
}: {
  poolId: number;
  mode: Mode;
  tz: string;
  rows: MatchRow[];
  liveUrl: string | null;
  importFrom: ImportFrom;
  stepsHref: string;
}) {
  const rows = useLiveRows(initialRows, liveUrl);
  const { picks, set, status, overall } = useMyPicks(poolId, rows);
  const [copying, startCopy] = useTransition();
  const now = useNow();
  const isOpen = (r: MatchRow) => Date.parse(r.closesAt) > now && status[r.id] !== "closed";

  const open = rows.filter(isOpen);
  const done = open.filter((r) => picks[r.id]).length;
  const nextClose = Math.min(...open.map((r) => Date.parse(r.closesAt)));

  // Un encabezado por día en vez de repetir la fecha en cada partido.
  const days = useMemo(() => {
    const day = new Intl.DateTimeFormat("es-MX", { timeZone: tz, weekday: "long", day: "numeric", month: "long" });
    const map = new Map<string, MatchRow[]>();
    for (const r of rows) {
      const k = day.format(new Date(r.kickoffAt));
      map.set(k, [...(map.get(k) ?? []), r]);
    }
    return [...map];
  }, [rows, tz]);

  function importPicks() {
    if (!importFrom) return;
    startCopy(async () => {
      const r = await importPicksAction(poolId, importFrom.poolId, open.map((x) => x.id)).catch(() => ({ error: "No se pudieron copiar. Inténtalo de nuevo.", message: undefined }));
      if (r.error) toast.error(r.error);
      else toast.success(r.message);
    });
  }

  let n = 0;
  return (
    <div className="grid gap-6">
      {open.length > 0 && (
        <div data-tutorial-id="v2-steps" className="sticky top-[calc(env(safe-area-inset-top)+4rem)] z-10 grid gap-3 rounded-2xl bg-[var(--color-surface-3)] p-4 shadow-[var(--shadow-elev-2)] lg:top-[4.5rem]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-2xl tabular">{done === open.length ? "Jornada completa" : `${done} de ${open.length}`}</p>
              <p suppressHydrationWarning className={cn("flex items-center gap-1.5 text-sm", nextClose - now < 3_600_000 ? "font-semibold text-[var(--color-arena)]" : "text-[var(--color-muted-foreground)]")}>
                <Timer className="size-4 shrink-0" /> Cierra en {closesIn(nextClose - now)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {overall === "retry" && <SaveStatus status={overall} className="max-sm:text-xs" />}
              {done < open.length && (
                <Button asChild>
                  <Link href={stepsHref}>
                    <Zap /> Paso a paso
                  </Link>
                </Button>
              )}
            </div>
          </div>
          <div className="flex gap-1" aria-hidden>
            {open.map((r) => (
              <span key={r.id} className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--color-foreground)]/10">
                <span className={cn("block h-full origin-left rounded-full bg-[var(--color-arena)] transition-transform duration-500 ease-snap", picks[r.id] ? "scale-x-100" : "scale-x-0")} />
              </span>
            ))}
          </div>
        </div>
      )}

      {importFrom && done < open.length && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--color-surface-2)] p-4">
          <p className="text-sm">
            Ya pronosticaste {importFrom.count} de estos partidos en <b>{importFrom.name}</b>.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={importPicks} disabled={copying}>
            {copying ? <Loader2 className="animate-spin" /> : <Copy />} Copiarlos
          </Button>
        </div>
      )}

      {days.map(([day, list]) => (
        <section key={day} className="grid gap-3">
          <h2 className="font-display text-2xl first-letter:uppercase">{day}</h2>
          <div className="grid items-start gap-3 lg:grid-cols-2">
            {list.map((r) => {
              const i = n++;
              return (
                <div key={r.id} className="stagger" style={{ "--i": i } as React.CSSProperties} data-tutorial-id={i === 0 ? "v2-picks" : undefined}>
                  {isOpen(r) ? (
                    <OpenMatch row={r} mode={mode} tz={tz} pick={picks[r.id]} status={status[r.id] ?? null} now={now} onPick={(p) => set(r.id, p)} />
                  ) : (
                    <ClosedMatch row={r} mode={mode} tz={tz} pick={picks[r.id]} />
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

const plate = (r: MatchRow, strength: string) => ({ "--h": r.home.color, "--a": r.away.color, "--plate": strength }) as React.CSSProperties;
const hour = (r: MatchRow, tz: string) => new Intl.DateTimeFormat("es-MX", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(new Date(r.kickoffAt));

function OpenMatch({ row: r, mode, tz, pick, status, now, onPick }: { row: MatchRow; mode: Mode; tz: string; pick: Pick | null; status: PickStatus | null; now: number; onPick: (p: Pick) => void }) {
  const left = Date.parse(r.closesAt) - now;
  const goals = (side: "home" | "away", v: number) => onPick({ home: pick?.home ?? 0, away: pick?.away ?? 0, [side]: v, outcome: null } as Pick);
  return (
    <article className="plate grid gap-3 rounded-2xl p-4 pt-3" style={plate(r, pick ? "44%" : "20%")}>
      <header className="flex h-6 items-center justify-between gap-2 text-sm text-[var(--color-muted-foreground)]">
        <span>
          {hour(r, tz)}
          {r.leg ? ` · ${r.leg === 1 ? "Ida" : "Vuelta"}` : ""}
        </span>
        {status ? (
          <SaveStatus status={status} />
        ) : left < 86_400_000 ? (
          <span suppressHydrationWarning className={cn(left < 3_600_000 && "font-semibold text-[var(--color-arena)]")}>
            Cierra en {closesIn(left)}
          </span>
        ) : (
          !pick && <span>Sin pronosticar</span>
        )}
      </header>
      {mode === "solo_ganador" ? (
        <WinnerPicker home={r.home} away={r.away} value={pick?.outcome ?? null} onChange={(o) => onPick({ home: null, away: null, outcome: o })} />
      ) : (
        <div className="grid gap-1.5">
          {(["home", "away"] as const).map((side) => (
            <div key={side} className="flex items-center gap-3">
              <Crest name={r[side].name} crestPath={r[side].crest} color={r[side].color} size={44} />
              <span className="min-w-0 flex-1 text-balance break-words font-display text-xl !leading-none sm:text-2xl">{r[side].name}</span>
              <GoalStepper value={pick?.[side] ?? null} onChange={(v) => goals(side, v)} label={`goles de ${r[side].name}`} />
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

function ClosedMatch({ row: r, mode, tz, pick }: { row: MatchRow; mode: Mode; tz: string; pick: Pick | null }) {
  const live = r.status === "live";
  const res = pick && r.score ? scorePick(mode, pick.outcome ? { outcome: pick.outcome } : { home: pick.home!, away: pick.away! }, r.score) : null;
  const total = r.score ? `${r.score.home}-${r.score.away}` : "";
  const before = useRef(total);
  const [goal, setGoal] = useState(0);
  useEffect(() => {
    if (before.current && total !== before.current) setGoal((g) => g + 1);
    before.current = total;
  }, [total]);
  return (
    <article key={goal} className={cn("plate relative grid gap-3 overflow-hidden rounded-2xl p-4 pt-3", goal > 0 && "goal-flash", live && "ring-2 ring-[var(--color-arena)]")} style={plate(r, live ? "44%" : "20%")}>
      <header className="flex h-6 items-center justify-between gap-2 text-sm text-[var(--color-muted-foreground)]">
        {live ? (
          <span className="flex items-center gap-2 font-semibold text-[var(--color-arena)]">
            <span className="size-2 animate-pulse rounded-full bg-[var(--color-arena)]" /> En vivo {r.minute ? `${r.minute}'` : ""}
          </span>
        ) : (
          <span>{r.status === "finished" ? "Final" : r.status === "postponed" ? "Aplazado" : r.status === "cancelled" ? "Cancelado" : hour(r, tz)}</span>
        )}
        {!r.score && (
          <span className="flex items-center gap-1.5">
            <Lock className="size-3.5" /> Cerrado
          </span>
        )}
      </header>
      <div className="grid gap-1.5">
        {(["home", "away"] as const).map((side) => (
          <div key={side} className="flex h-12 items-center gap-3">
            <Crest name={r[side].name} crestPath={r[side].crest} color={r[side].color} size={44} />
            <span className="min-w-0 flex-1 text-balance break-words font-display text-xl !leading-none sm:text-2xl">{r[side].name}</span>
            {r.score && (
              <span key={r.score[side]} className={cn("digit-up font-display text-4xl tabular", live && "text-[var(--color-arena)]")}>
                {r.score[side]}
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-[var(--color-foreground)]/10 pt-3 text-sm">
        <span className="text-[var(--color-muted-foreground)]">
          {pick ? (
            <>
              Pusiste <b className="font-display text-lg tabular text-[var(--color-foreground)]">{pick.outcome ? OUTCOME_LABEL[pick.outcome] : `${pick.home}-${pick.away}`}</b>
            </>
          ) : (
            "No pronosticaste este partido"
          )}
        </span>
        {res && (
          <span className={cn("rounded-full px-3 py-1 font-semibold tabular", res.exact ? "bg-[var(--color-brand)] text-white" : res.points > 0 ? "bg-[var(--color-foreground)] text-[var(--color-bg)]" : "bg-[var(--color-foreground)]/10 text-[var(--color-muted-foreground)]")}>
            {res.exact && mode === "marcador" ? "¡Exacto! " : ""}+{res.points}
            {live ? " por ahora" : ""}
          </span>
        )}
      </div>
      {r.others.length > 0 && <GroupPicks row={r} mode={mode} />}
    </article>
  );
}

/** Qué puso el grupo: reparto local/empate/visita con el color de cada club y, al abrir, quién puso qué. */
function GroupPicks({ row: r, mode }: { row: MatchRow; mode: Mode }) {
  const list = r.others
    .map((o) => {
      const pick = o.outcome ? { outcome: o.outcome } : o.home != null && o.away != null ? { home: o.home, away: o.away } : null;
      return { ...o, side: o.outcome ?? sideOf(o.home ?? 0, o.away ?? 0), pts: pick && r.score ? (scorePick(mode, pick, r.score)?.points ?? 0) : null, label: o.outcome ? OUTCOME_LABEL[o.outcome] : `${o.home}-${o.away}` };
    })
    .sort((a, b) => (b.pts ?? 0) - (a.pts ?? 0) || a.name.localeCompare(b.name));
  const share = (["H", "D", "A"] as const).map((k) => ({ k, n: list.filter((o) => o.side === k).length })).filter((s) => s.n);
  const color = { H: r.home.color, D: "#8b93a3", A: r.away.color };
  return (
    <details className="group">
      <summary className="press grid cursor-pointer list-none gap-2 rounded-lg [&::-webkit-details-marker]:hidden">
        <span className="flex items-center justify-between text-sm text-[var(--color-muted-foreground)]">
          Qué puso el grupo
          <ChevronDown className="size-4 transition-transform duration-200 group-open:rotate-180" />
        </span>
        <span className="flex h-7 gap-0.5 overflow-hidden rounded-lg text-xs font-semibold">
          {share.map((s) => (
            <span key={s.k} className="club grid min-w-7 place-items-center bg-[var(--club)] text-[var(--club-ink)]" style={{ "--c": color[s.k], flexGrow: s.n } as React.CSSProperties} title={`${OUTCOME_LABEL[s.k]}: ${s.n}`}>
              {Math.round((s.n / list.length) * 100)}%
            </span>
          ))}
        </span>
      </summary>
      <ul className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {list.map((o, i) => (
          <li key={`${o.name}-${i}`} className="flex items-center justify-between gap-2">
            <span className="truncate">{o.name}</span>
            <span className="flex items-center gap-2 tabular">
              {o.label}
              {o.pts != null && <b className={cn("w-7 text-right", o.pts > 0 ? "text-[var(--color-arena)]" : "text-[var(--color-muted-foreground)]")}>+{o.pts}</b>}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
