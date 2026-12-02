"use client";

import { useState, useTransition } from "react";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import { ScoreStepper } from "@/components/forms/score-stepper";
import { Button } from "@/components/ui/button";
import { scorePick, type Mode, type Outcome } from "@/lib/scoring/quiniela";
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
};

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

export function PicksForm({ poolId, mode, tz, rows }: { poolId: number; mode: Mode; tz: string; rows: MatchRow[] }) {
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
      const r = await savePicksAction(poolId, picks);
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
