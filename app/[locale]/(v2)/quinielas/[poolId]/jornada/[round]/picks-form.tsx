"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Copy, Lock, Timer } from "lucide-react";
import { toast } from "sonner";
import { ScoreStepper } from "@/components/forms/score-stepper";
import { SaveOverlay } from "@/components/predictions/save-overlay";
import { TeamPole, WinnerPicker, type PickTeam } from "@/components/v2/winner-picker";
import { Button } from "@/components/ui/button";
import { renderSaveToast } from "@/lib/predictions/save-toast-render";
import { scorePick, type Mode, type Outcome } from "@/lib/scoring/quiniela";
import { mergeLive, shouldPoll, type LiveJsonMatch } from "@/lib/v2/live";
import { cn } from "@/lib/utils";
import { importPicksAction, savePicksAction } from "../../../actions";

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

const OUTCOME_LABEL = { H: "Local", D: "Empate", A: "Visita" } as const;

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
  const m = Math.floor(ms / 60_000);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} h ${m % 60} min`;
  return `${Math.floor(h / 24)} días`;
}

function OthersPicks({ row, mode }: { row: MatchRow; mode: Mode }) {
  if (!row.others.length) return null;
  const list = row.others
    .map((o) => {
      const pick = o.outcome ? { outcome: o.outcome } : o.home != null && o.away != null ? { home: o.home, away: o.away } : null;
      const pts = pick && row.score ? (scorePick(mode, pick, row.score)?.points ?? 0) : null;
      return { ...o, pts, label: o.outcome ? OUTCOME_LABEL[o.outcome] : `${o.home}-${o.away}` };
    })
    .sort((a, b) => (b.pts ?? 0) - (a.pts ?? 0) || a.name.localeCompare(b.name));
  // Estadística del grupo: el pronóstico más repetido.
  const freq = new Map<string, number>();
  for (const o of list) freq.set(o.label, (freq.get(o.label) ?? 0) + 1);
  const [top, topN] = [...freq.entries()].sort((a, b) => b[1] - a[1])[0];
  return (
    <details className="group rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)]/50 px-3 py-2 text-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[var(--color-muted-foreground)]">
        <span className="font-mono text-[0.6rem] uppercase tracking-[0.24em]">Pronósticos del grupo ({list.length})</span>
        <span className="text-xs">
          Más repetido: <b className="text-[var(--color-foreground)]">{top}</b> ({Math.round((topN / list.length) * 100)}%)
        </span>
      </summary>
      <ul className="mt-2 grid gap-1">
        {list.map((o, i) => (
          <li key={`${o.name}-${i}`} className="flex justify-between gap-2">
            <span className="truncate">{o.name}</span>
            <span className="font-mono tabular">
              {o.label}
              {o.pts != null && <b className={cn("ml-2", o.pts > 0 ? "text-[var(--color-arena)]" : "text-[var(--color-muted-foreground)]")}>+{o.pts}</b>}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}

type Draft = { home: number; away: number; outcome: Outcome | null; touched: boolean };

const draftOf = (r: MatchRow): Draft => ({ home: r.pick?.home ?? 0, away: r.pick?.away ?? 0, outcome: r.pick?.outcome ?? null, touched: false });

/**
 * Directo sin tocar el servidor: consulta live.json (CDN) cada ~15 s solo si
 * hay partidos en ventana y la pestaña está visible. El navegador revalida con
 * ETag (304 si no hay cambios).
 */
function useLiveRows(initial: MatchRow[], liveUrl: string | null) {
  const [rows, setRows] = useState(initial);
  const ref = useRef(rows);
  ref.current = rows;
  useEffect(() => setRows(initial), [initial]);
  useEffect(() => {
    if (!liveUrl) return;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const tick = async () => {
      if (document.visibilityState === "visible" && shouldPoll(ref.current, Date.now())) {
        try {
          const res = await fetch(liveUrl, { cache: "no-cache" });
          if (res.ok) {
            const data = (await res.json()) as { matches: LiveJsonMatch[] };
            setRows((rs) => mergeLive(rs, data.matches));
          }
        } catch {
          // Sin red: se reintenta en la siguiente vuelta.
        }
      }
      if (!stopped) timer = setTimeout(tick, 15_000 + Math.random() * 5_000);
    };
    void tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [liveUrl]);
  return rows;
}

export type ImportFrom = { poolId: number; name: string; count: number } | null;

export function PicksForm({
  poolId,
  mode,
  tz,
  rows: initialRows,
  liveUrl,
  importFrom,
}: {
  poolId: number;
  mode: Mode;
  tz: string;
  rows: MatchRow[];
  liveUrl: string | null;
  importFrom: ImportFrom;
}) {
  const rows = useLiveRows(initialRows, liveUrl);
  const [drafts, setDrafts] = useState<Record<number, Draft>>(() => Object.fromEntries(initialRows.map((r) => [r.id, draftOf(r)])));
  // Tras importar o recargar datos del servidor: los borradores sin tocar siguen al servidor.
  useEffect(() => {
    setDrafts((d) => Object.fromEntries(initialRows.map((r) => [r.id, d[r.id]?.touched ? d[r.id] : draftOf(r)])));
  }, [initialRows]);
  const [pending, start] = useTransition();
  const now = useNow();
  const isOpen = (r: MatchRow) => new Date(r.closesAt).getTime() > now;
  const fmt = new Intl.DateTimeFormat("es-MX", { timeZone: tz, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  const set = (id: number, patch: Partial<Draft>) => setDrafts((d) => ({ ...d, [id]: { ...d[id], ...patch, touched: true } }));
  const dirty = rows.filter((r) => isOpen(r) && drafts[r.id]?.touched).length;

  // Aviso al salir con cambios sin guardar.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  function save() {
    const picks = rows
      .filter((r) => isOpen(r) && (drafts[r.id].touched || r.pick))
      .filter((r) => mode === "marcador" || drafts[r.id].outcome)
      .map((r) => (mode === "marcador" ? { matchId: r.id, home: drafts[r.id].home, away: drafts[r.id].away } : { matchId: r.id, outcome: drafts[r.id].outcome }));
    if (!picks.length) return void toast.info(mode === "solo_ganador" ? "Elige 1, X o 2 en algún partido." : "No hay cambios que guardar.");
    start(async () => {
      // Reintentos con espera creciente ante fallos de red/servidor (el guardado
      // es idempotente). Los errores de negocio (cerrado, límite) no se reintentan.
      let r: Awaited<ReturnType<typeof savePicksAction>> | null = null;
      for (let attempt = 0; attempt < 4 && !r; attempt++) {
        try {
          r = await savePicksAction(poolId, picks);
        } catch {
          if (attempt === 3) return void toast.error("No se pudo guardar. Revisa tu conexión y vuelve a intentarlo.");
          await new Promise((res) => setTimeout(res, 500 * 3 ** attempt + Math.random() * 400));
        }
      }
      if (!r) return;
      if (r.error) return void toast.error(r.error);
      navigator.vibrate?.(15);
      toast.custom((id) => renderSaveToast(id, { successTitle: "Pronósticos guardados", successDescription: r.message ?? "Puedes cambiarlos hasta que cierre cada partido." }));
      setDrafts((d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, { ...v, touched: false }])));
    });
  }

  function importPicks() {
    if (!importFrom) return;
    start(async () => {
      const r = await importPicksAction(poolId, importFrom.poolId, rows.filter(isOpen).map((x) => x.id));
      if (r.error) toast.error(r.error);
      else toast.success(r.message);
    });
  }

  const open = rows.filter(isOpen);
  const done = open.filter((r) => r.pick && (mode === "marcador" ? r.pick.home != null : r.pick.outcome)).length;
  const nextClose = open.map((r) => new Date(r.closesAt).getTime()).sort((a, b) => a - b)[0];

  return (
    <div className="grid gap-4">
      <SaveOverlay open={pending} label="Guardando tus pronósticos" />

      {open.length > 0 && (
        <div className="grid gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-[var(--color-muted-foreground)]">
              {done}/{open.length} pronosticados
            </p>
            {nextClose && (
              <p className={cn("flex items-center gap-1.5 whitespace-nowrap font-mono text-[0.62rem] uppercase tracking-[0.1em]", nextClose - now < 3_600_000 ? "animate-pulse text-[var(--color-arena)]" : "text-[var(--color-muted-foreground)]")}>
                <Timer className="size-3.5" /> Cierra en {closesIn(nextClose - now)}
              </p>
            )}
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[var(--color-surface-2)]">
            <div className="h-full rounded-full bg-[var(--color-arena)] shadow-[var(--shadow-arena)] transition-[width] duration-500" style={{ width: `${(done / open.length) * 100}%` }} />
          </div>
        </div>
      )}

      {importFrom && open.length > 0 && done < open.length && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--color-arena)]/50 bg-[color-mix(in_oklch,var(--color-arena)_5%,transparent)] p-4 text-sm">
          <p>
            Tienes {importFrom.count} pronósticos de esta jornada en <b>{importFrom.name}</b>. ¿Los copias aquí?
          </p>
          <Button type="button" variant="outline" size="sm" onClick={importPicks} disabled={pending}>
            <Copy className="size-4" /> Copiar
          </Button>
        </div>
      )}

      {rows.map((r, i) => {
        const d = drafts[r.id];
        const isLive = r.status === "live";
        const opened = isOpen(r);
        const pick = r.pick && (mode === "marcador" ? r.pick.home != null && { home: r.pick.home!, away: r.pick.away! } : r.pick.outcome && { outcome: r.pick.outcome });
        // Puntos (provisionales si el partido está en juego): mismo motor que el servidor.
        const res = pick && r.score ? scorePick(mode, pick, r.score) : null;
        const pts = res ? res.points : null;
        const closeMs = new Date(r.closesAt).getTime() - now;
        return (
          <article
            key={r.id}
            style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
            className={cn(
              "rise-in relative grid gap-4 overflow-hidden rounded-xl border bg-[var(--color-surface)] p-4",
              isLive ? "border-[var(--color-arena)]/60 shadow-[var(--shadow-arena)]" : d?.touched ? "border-[var(--color-arena)]/40" : "border-[var(--color-border)]",
            )}
          >
            {isLive && <div aria-hidden className="spotlight pointer-events-none absolute inset-0 opacity-60" />}
            <div className="halftone pointer-events-none absolute inset-0 opacity-[0.03]" aria-hidden />
            <header className="relative flex items-center justify-between gap-2 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-[var(--color-muted-foreground)]">
              <span>
                {fmt.format(new Date(r.kickoffAt))}
                {r.leg ? ` · ${r.leg === 1 ? "Ida" : "Vuelta"}` : ""}
              </span>
              <span className="flex items-center gap-1.5">
                {isLive && (
                  <b className="flex items-center gap-1.5 text-[var(--color-arena)]">
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--color-arena)] opacity-75" />
                      <span className="relative inline-flex size-2 rounded-full bg-[var(--color-arena)]" />
                    </span>
                    En vivo {r.minute ? `${r.minute}'` : ""}
                  </b>
                )}
                {r.status === "finished" && "Final"}
                {!opened && r.status === "scheduled" && (
                  <>
                    <Lock className="size-3" /> Cerrado
                  </>
                )}
                {opened && closeMs < 86_400_000 && <span className={cn("whitespace-nowrap", closeMs < 3_600_000 && "text-[var(--color-arena)]")}><Timer className="mr-1 inline size-3" />{closesIn(closeMs)}</span>}
              </span>
            </header>

            {opened && mode === "solo_ganador" ? (
              <WinnerPicker home={r.home} away={r.away} value={d.outcome} onChange={(o) => set(r.id, { outcome: o })} />
            ) : (
              <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <TeamPole team={r.home} align="start" size={40} nameClass="text-base sm:text-lg" />
                <span className={cn("min-w-16 text-center font-display text-3xl tabular", isLive && "text-[var(--color-arena)] glow-arena")}>
                  {r.score ? `${r.score.home}-${r.score.away}` : <span className="text-base text-[var(--color-muted-foreground)]">vs</span>}
                </span>
                <TeamPole team={r.away} align="end" size={40} nameClass="text-base sm:text-lg" />
              </div>
            )}

            {opened && mode === "marcador" && (
              <div className="relative flex items-center justify-center gap-4">
                <ScoreStepper value={d.home} onChange={(v) => set(r.id, { home: v })} max={30} ariaLabel={`Goles ${r.home.name}`} />
                <span className="font-display text-2xl text-[var(--color-muted-foreground)]">-</span>
                <ScoreStepper value={d.away} onChange={(v) => set(r.id, { away: v })} max={30} ariaLabel={`Goles ${r.away.name}`} />
              </div>
            )}

            {!opened && (
              <div className="relative flex items-center justify-center gap-3 text-sm">
                <span className="font-mono text-[0.6rem] uppercase tracking-[0.24em] text-[var(--color-muted-foreground)]">Tu pronóstico</span>
                <b className="font-display text-xl tabular">
                  {!r.pick ? "—" : mode === "marcador" ? `${r.pick.home}-${r.pick.away}` : OUTCOME_LABEL[r.pick.outcome ?? "D"]}
                </b>
                {pts != null && (
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold tabular",
                      res?.exact ? "bg-[var(--color-arena)] text-white shadow-[var(--shadow-arena)]" : pts > 0 ? "bg-[color-mix(in_oklch,var(--color-pitch)_20%,transparent)] text-[var(--color-pitch)]" : "bg-[var(--color-surface-2)] text-[var(--color-muted-foreground)]",
                    )}
                  >
                    {isLive ? "provisional " : ""}+{pts}
                  </span>
                )}
              </div>
            )}
            {!opened && <OthersPicks row={r} mode={mode} />}
          </article>
        );
      })}

      {open.length > 0 && (
        <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+4.75rem)] z-10 lg:bottom-4">
          <Button type="button" size="lg" className="h-14 w-full font-display text-lg uppercase tracking-[0.12em] shadow-[var(--shadow-arena)]" onClick={save} disabled={pending}>
            {pending ? "Guardando…" : dirty ? `Guardar ${dirty} cambio${dirty > 1 ? "s" : ""}` : "Guardar pronósticos"}
          </Button>
        </div>
      )}
    </div>
  );
}
