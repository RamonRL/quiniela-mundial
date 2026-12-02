"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import { ScoreStepper } from "@/components/forms/score-stepper";
import { Button } from "@/components/ui/button";
import { scorePick, type Mode, type Outcome } from "@/lib/scoring/quiniela";
import { mergeLive, shouldPoll, type LiveJsonMatch } from "@/lib/v2/live";
import { savePicksAction } from "../../../actions";

export type MatchRow = {
  id: number;
  kickoffAt: string;
  closesAt: string;
  status: string;
  leg: number | null;
  minute: number | null;
  score: { home: number; away: number } | null;
  home: string;
  away: string;
  homeColor: string;
  awayColor: string;
  pick: { home: number | null; away: number | null; outcome: Outcome | null } | null;
  /** Pronósticos del resto del grupo (solo llegan si el partido ya cerró). */
  others: { name: string; home: number | null; away: number | null; outcome: Outcome | null }[];
};

const OUTCOME_LABEL = { H: "Local", D: "Empate", A: "Visitante" } as const;

function OthersPicks({ row, mode }: { row: MatchRow; mode: Mode }) {
  if (!row.others.length) return null;
  const withPts = row.others
    .map((o) => {
      const pick = o.outcome ? { outcome: o.outcome } : o.home != null && o.away != null ? { home: o.home, away: o.away } : null;
      const pts = pick && row.score ? (scorePick(mode, pick, row.score)?.points ?? 0) : null;
      return { ...o, pts, label: o.outcome ? OUTCOME_LABEL[o.outcome] : `${o.home} - ${o.away}` };
    })
    .sort((a, b) => (b.pts ?? 0) - (a.pts ?? 0) || a.name.localeCompare(b.name));
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-[var(--color-muted-foreground)]">Pronósticos del grupo ({row.others.length})</summary>
      <ul className="mt-2 grid gap-1">
        {withPts.map((o) => (
          <li key={`${o.name}-${o.label}`} className="flex justify-between gap-2">
            <span className="truncate">{o.name}</span>
            <span className="tabular-nums">{o.label}{o.pts != null && <b className="ml-2">+{o.pts}</b>}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

type Draft = { home: number; away: number; outcome: Outcome | null; touched: boolean };

/** Avatar genérico de equipo: iniciales sobre su color (sin escudos oficiales). */
function TeamBadge({ name, color }: { name: string; color: string }) {
  const initials = name.split(/\s+/).filter((w) => w.length > 2).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || name.slice(0, 2).toUpperCase();
  return (
    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-black text-white" style={{ background: color }}>
      {initials}
    </span>
  );
}

/**
 * Directo sin tocar el servidor: consulta live.json (CDN) cada ~15 s solo si
 * hay partidos en ventana y la pestaña está visible. El navegador revalida con
 * ETag (304 si no hay cambios).
 */
function useLiveRows(initial: MatchRow[], liveUrl: string | null) {
  const [rows, setRows] = useState(initial);
  const ref = useRef(rows);
  ref.current = rows;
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

export function PicksForm({ poolId, mode, tz, rows: initialRows, liveUrl }: { poolId: number; mode: Mode; tz: string; rows: MatchRow[]; liveUrl: string | null }) {
  const rows = useLiveRows(initialRows, liveUrl);
  const [drafts, setDrafts] = useState<Record<number, Draft>>(() =>
    Object.fromEntries(
      rows.map((r) => [r.id, { home: r.pick?.home ?? 0, away: r.pick?.away ?? 0, outcome: r.pick?.outcome ?? null, touched: false }]),
    ),
  );
  const [pending, start] = useTransition();
  const now = Date.now();
  const isOpen = (r: MatchRow) => new Date(r.closesAt).getTime() > now;
  const fmt = new Intl.DateTimeFormat("es-MX", { timeZone: tz, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  const set = (id: number, patch: Partial<Draft>) => setDrafts((d) => ({ ...d, [id]: { ...d[id], ...patch, touched: true } }));

  function save() {
    const picks = rows
      .filter((r) => isOpen(r) && (drafts[r.id].touched || r.pick))
      .filter((r) => mode === "marcador" || drafts[r.id].outcome)
      .map((r) => (mode === "marcador" ? { matchId: r.id, home: drafts[r.id].home, away: drafts[r.id].away } : { matchId: r.id, outcome: drafts[r.id].outcome }));
    if (!picks.length) return toast.info("No hay cambios que guardar.");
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
      if (r.error) toast.error(r.error);
      else {
        toast.success(r.message);
        setDrafts((d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, { ...v, touched: false }])));
      }
    });
  }

  const anyOpen = rows.some(isOpen);
  return (
    <div className="grid gap-3">
      {rows.map((r) => {
        const d = drafts[r.id];
        const open = isOpen(r);
        const pick = r.pick && (mode === "marcador" ? r.pick.home != null && { home: r.pick.home!, away: r.pick.away! } : r.pick.outcome && { outcome: r.pick.outcome });
        // Puntos (provisionales si el partido está en juego): mismo motor que el servidor.
        const pts = pick && r.score ? (scorePick(mode, pick, r.score)?.points ?? 0) : null;
        return (
          <div key={r.id} className="grid gap-3 rounded-xl border border-[var(--color-border)] p-4">
            <div className="flex items-center justify-between text-xs text-[var(--color-muted-foreground)]">
              <span>{fmt.format(new Date(r.kickoffAt))}{r.leg ? ` · ${r.leg === 1 ? "Ida" : "Vuelta"}` : ""}</span>
              <span className="flex items-center gap-1">
                {r.status === "live" && <b className="text-[var(--color-arena)]">EN VIVO {r.minute ? `${r.minute}'` : ""}</b>}
                {r.status === "finished" && "Final"}
                {!open && r.status === "scheduled" && <><Lock className="size-3" /> Cerrado</>}
              </span>
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <span className="flex min-w-0 items-center gap-2"><TeamBadge name={r.home} color={r.homeColor} /><span className="truncate font-semibold">{r.home}</span></span>
              <span className="text-center font-mono text-lg font-black tabular-nums">{r.score ? `${r.score.home} - ${r.score.away}` : "vs"}</span>
              <span className="flex min-w-0 items-center justify-end gap-2"><span className="truncate text-right font-semibold">{r.away}</span><TeamBadge name={r.away} color={r.awayColor} /></span>
            </div>
            {open ? (
              mode === "marcador" ? (
                <div className="flex items-center justify-center gap-4">
                  <ScoreStepper value={d.home} onChange={(v) => set(r.id, { home: v })} max={30} ariaLabel={`Goles ${r.home}`} />
                  <span className="text-[var(--color-muted-foreground)]">-</span>
                  <ScoreStepper value={d.away} onChange={(v) => set(r.id, { away: v })} max={30} ariaLabel={`Goles ${r.away}`} />
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {(["H", "D", "A"] as const).map((o) => (
                    <Button key={o} type="button" variant={d.outcome === o ? "default" : "outline"} onClick={() => set(r.id, { outcome: o })}>
                      {o === "H" ? "Local" : o === "D" ? "Empate" : "Visitante"}
                    </Button>
                  ))}
                </div>
              )
            ) : (
              <p className="text-center text-sm">
                Tu pronóstico:{" "}
                <b>
                  {!r.pick ? "—" : mode === "marcador" ? `${r.pick.home} - ${r.pick.away}` : { H: "Local", D: "Empate", A: "Visitante" }[r.pick.outcome ?? "D"]}
                </b>
                {pts != null && <span className="ml-2 rounded-full bg-[var(--color-surface-2)] px-2 py-0.5 text-xs">{r.status === "live" ? "provisional " : ""}+{pts} pts</span>}
              </p>
            )}
            {!open && <OthersPicks row={r} mode={mode} />}
          </div>
        );
      })}
      {anyOpen && (
        <div className="sticky bottom-3">
          <Button type="button" size="lg" className="w-full" onClick={save} disabled={pending}>
            {pending ? "Guardando…" : "Guardar pronósticos"}
          </Button>
        </div>
      )}
    </div>
  );
}
