"use client";

import { useCallback, useMemo, useRef, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { PickQueue, type Pick, type PickStatus } from "@/lib/v2/pick-queue";
import { PICKED_EVENT, type PickedDetail } from "@/components/v2/shell";

type Row = { id: number; kickoffAt: string; pick: { home: number | null; away: number | null; outcome: "H" | "D" | "A" | null } | null };
/** `edits`: sin confirmar por el servidor. `confirmed`: guardado en esta visita (manda sobre la página, que puede ser vieja). */
type Snap = { edits: Record<number, Pick>; confirmed: Record<number, Pick>; status: Record<number, PickStatus> };

const EMPTY: Snap = { edits: {}, confirmed: {}, status: {} };
const WEEK = 7 * 86_400_000;
const KEEP_MS = 86_400_000;

const toPick = (p: Row["pick"]): Pick | null =>
  !p ? null : p.outcome ? { home: null, away: null, outcome: p.outcome } : p.home != null && p.away != null ? { home: p.home, away: p.away, outcome: null } : null;
const omit = <T,>(o: Record<number, T>, ids: number[]) => Object.fromEntries(Object.entries(o).filter(([id]) => !ids.includes(Number(id)))) as Record<number, T>;

/**
 * Una sola cola por persona y quiniela para toda la app: la portada, la lista y
 * el paso a paso comparten lo pendiente, así que no pueden pisarse. Lo que aún
 * no confirmó el servidor se guarda en el teléfono y se reenvía al volver.
 */
class PicksStore {
  snap = EMPTY;
  rows: Row[] = [];
  private listeners = new Set<() => void>();
  private restored = false;
  private key: string;
  readonly queue: PickQueue;

  constructor(userId: string, poolId: number) {
    this.key = `qf-picks:${userId}:${poolId}`;
    this.queue = new PickQueue(
      async (picks) => {
        const res = await fetch(`/api/v2/pools/${poolId}/picks`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ picks }), keepalive: true });
        if (res.status === 401) window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { savedIds: number[] };
        const saved = picks.filter((p) => data.savedIds.includes(p.matchId));
        for (const { matchId } of saved) {
          const row = this.rows.find((r) => r.id === matchId);
          // El contador del menú solo cuenta los de los próximos 7 días.
          if (row && !row.pick && !this.snap.confirmed[matchId] && Date.parse(row.kickoffAt) - Date.now() < WEEK) window.dispatchEvent(new CustomEvent<PickedDetail>(PICKED_EVENT, { detail: { poolId, matchId } }));
        }
        this.update({ confirmed: { ...this.snap.confirmed, ...Object.fromEntries(saved.map((p) => [p.matchId, toPick({ home: p.home ?? null, away: p.away ?? null, outcome: (p.outcome ?? null) as "H" | "D" | "A" | null })!])) } });
        return data;
      },
      (ids, s) => {
        const pending = s === "saving" || s === "retry";
        this.update({
          status: { ...this.snap.status, ...Object.fromEntries(ids.map((id) => [id, s])) },
          edits: pending ? { ...this.snap.edits, ...Object.fromEntries(ids.map((id) => [id, this.queue.latest.get(id)!])) } : omit(this.snap.edits, ids),
        });
        this.persist();
        if (s === "closed") toast.error(ids.length === 1 ? "Ese partido ya cerró: tu último cambio no se guardó." : "Esos partidos ya cerraron: tus últimos cambios no se guardaron.");
      },
    );
    const flush = () => this.queue.flush();
    window.addEventListener("pagehide", flush);
    window.addEventListener("online", flush);
    document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    this.restore();
    return () => {
      this.listeners.delete(fn);
      // Al salir de la pantalla, los avisos ya vistos ("Guardado") no se arrastran a la siguiente.
      if (!this.listeners.size) this.snap = { ...this.snap, status: Object.fromEntries(Object.entries(this.snap.status).filter(([id]) => Number(id) in this.snap.edits)) };
    };
  };

  private update(p: Partial<Snap>) {
    this.snap = { ...this.snap, ...p };
    for (const fn of this.listeners) fn();
  }

  private persist() {
    try {
      if (Object.keys(this.snap.edits).length) localStorage.setItem(this.key, JSON.stringify({ at: Date.now(), edits: this.snap.edits }));
      else localStorage.removeItem(this.key);
    } catch {
      // Sin almacenamiento (modo privado): sigue en memoria.
    }
  }

  // ponytail: gana lo pendiente de este teléfono si hace menos de un día; si
  // molesta a quien use dos dispositivos, comparar con la fecha del servidor.
  private restore() {
    if (this.restored) return;
    this.restored = true;
    try {
      const saved = JSON.parse(localStorage.getItem(this.key) ?? "null") as { at: number; edits: Record<number, Pick> } | null;
      if (saved && Date.now() - saved.at < KEEP_MS) for (const [id, p] of Object.entries(saved.edits)) this.queue.set(Number(id), p);
    } catch {
      // Dato ilegible: se ignora.
    }
  }
}

const stores = new Map<string, PicksStore>();
function storeOf(userId: string, poolId: number) {
  if (typeof window === "undefined") return null;
  const key = `${userId}:${poolId}`;
  if (!stores.has(key)) stores.set(key, new PicksStore(userId, poolId));
  return stores.get(key)!;
}
const noop = () => () => {};

/**
 * Mis pronósticos con autoguardado, para la portada, la lista y el paso a paso.
 * Va por PUT /api/v2/pools/:id/picks: una consulta por envío, sin recalcular página.
 */
export function useMyPicks(userId: string, poolId: number, rows: Row[]) {
  const store = storeOf(userId, poolId);
  if (store) store.rows = rows;
  const { edits, confirmed, status } = useSyncExternalStore(store?.subscribe ?? noop, () => store?.snap ?? EMPTY, () => EMPTY);

  const picks = useMemo(() => Object.fromEntries(rows.map((r) => [r.id, edits[r.id] ?? confirmed[r.id] ?? toPick(r.pick)])) as Record<number, Pick | null>, [rows, edits, confirmed]);
  const rowsRef = useRef(rows);
  rowsRef.current = rows;

  /** Marcador: cambia un lado sobre lo último elegido, no sobre lo que había al pintar. */
  const setGoals = useCallback(
    (id: number, side: "home" | "away", goals: number) => {
      if (!store) return;
      const cur = store.snap.edits[id] ?? store.snap.confirmed[id] ?? toPick(rowsRef.current.find((r) => r.id === id)?.pick ?? null);
      store.queue.set(id, { home: cur?.home ?? 0, away: cur?.away ?? 0, [side]: goals, outcome: null } as Pick);
    },
    [store],
  );
  const setOutcome = useCallback((id: number, outcome: "H" | "D" | "A") => store?.queue.set(id, { home: null, away: null, outcome }), [store]);

  const all = Object.values(status);
  const overall: PickStatus | null = all.includes("retry") ? "retry" : all.includes("saving") ? "saving" : all.includes("saved") ? "saved" : null;
  return { picks, setGoals, setOutcome, status, overall };
}
