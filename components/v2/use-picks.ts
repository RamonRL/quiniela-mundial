"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PickQueue, type Pick, type PickStatus } from "@/lib/v2/pick-queue";
import { PICKED_EVENT, type PickedDetail } from "@/components/v2/shell";

type Row = { id: number; kickoffAt: string; pick: { home: number | null; away: number | null; outcome: "H" | "D" | "A" | null } | null };

// Lo guardado en esta visita: al volver atrás, el navegador puede enseñar la
// página tal como se cargó; esto evita ver un pronóstico viejo.
const session = new Map<string, Pick>();
const WEEK = 7 * 86_400_000;

const toPick = (p: Row["pick"]): Pick | null =>
  !p ? null : p.outcome ? { home: null, away: null, outcome: p.outcome } : p.home != null && p.away != null ? { home: p.home, away: p.away, outcome: null } : null;

/**
 * Mis pronósticos con autoguardado, para la lista y el paso a paso. Va por
 * PUT /api/v2/pools/:id/picks: una consulta por envío, sin recalcular página.
 */
export function useMyPicks(poolId: number, rows: Row[]) {
  const [edits, setEdits] = useState<Record<number, Pick>>({});
  const [status, setStatus] = useState<Record<number, PickStatus>>({});
  const rowsRef = useRef(rows);
  rowsRef.current = rows;

  // La caché de la visita se aplica tras hidratar (el servidor no la conoce).
  useEffect(() => {
    const cached = Object.fromEntries(rowsRef.current.flatMap((r) => (session.has(`${poolId}:${r.id}`) ? [[r.id, session.get(`${poolId}:${r.id}`)!]] : [])));
    if (Object.keys(cached).length) setEdits((e) => ({ ...cached, ...e }));
  }, [poolId]);

  const picks = useMemo(() => Object.fromEntries(rows.map((r) => [r.id, edits[r.id] ?? toPick(r.pick)])) as Record<number, Pick | null>, [rows, edits]);

  const queue = useRef<PickQueue>(null);
  if (!queue.current && typeof window !== "undefined") {
    queue.current = new PickQueue(
      async (body, last) => {
        const res = await fetch(`/api/v2/pools/${poolId}/picks`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ picks: body }), keepalive: last });
        if (res.status === 401) window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      },
      (ids, s) => {
        setStatus((x) => ({ ...x, ...Object.fromEntries(ids.map((id) => [id, s])) }));
        if (s === "closed") {
          for (const id of ids) session.delete(`${poolId}:${id}`);
          setEdits((e) => Object.fromEntries(Object.entries(e).filter(([id]) => !ids.includes(Number(id)))));
        }
        if (s === "saved")
          for (const id of ids) {
            const row = rowsRef.current.find((r) => r.id === id);
            // El contador del menú solo cuenta los de los próximos 7 días.
            if (row && !row.pick && Date.parse(row.kickoffAt) - Date.now() < WEEK) window.dispatchEvent(new CustomEvent<PickedDetail>(PICKED_EVENT, { detail: { poolId, matchId: id } }));
          }
      },
    );
  }

  useEffect(() => {
    const flush = () => queue.current?.flush();
    const onHide = () => document.visibilityState === "hidden" && flush();
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, []);

  const set = useCallback(
    (id: number, pick: Pick) => {
      session.set(`${poolId}:${id}`, pick);
      setEdits((e) => ({ ...e, [id]: pick }));
      queue.current?.set(id, pick);
    },
    [poolId],
  );

  const all = Object.values(status);
  const overall: PickStatus | null = all.includes("retry") ? "retry" : all.includes("saving") ? "saving" : all.includes("saved") ? "saved" : null;
  return { picks, set, status, overall };
}
