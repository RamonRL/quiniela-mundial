"use client";

import { useEffect, useRef, useState } from "react";
import { mergeLive, shouldPoll, type LiveJsonMatch } from "@/lib/v2/live";

type LiveRow = { id: number; kickoffAt: string; status: string; minute: number | null; score: { home: number; away: number } | null };

/**
 * Directo sin tocar el servidor: consulta live.json (CDN) cada ~15 s solo si
 * hay partidos en ventana y la pestaña está visible. El navegador revalida con
 * ETag (304 si no hay cambios).
 */
export function useLiveRows<T extends LiveRow>(initial: T[], liveUrl: string | null) {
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

