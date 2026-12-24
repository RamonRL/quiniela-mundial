"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const H = 84;

/**
 * Rueda de goles: scroll nativo con imán, así que la inercia y el tacto son los
 * del sistema. El primer hueco ("–") es "sin pronosticar" y no se puede volver a él.
 */
export function GoalWheel({ value, onChange, label }: { value: number | null; onChange: (n: number) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mounted = useRef(false);
  // Destino de un desplazamiento nuestro (no del dedo): sus pasos intermedios no cuentan.
  const auto = useRef<number | null>(null);
  // Lo que marca la rueda y aún no se ha avisado; se envía también al desmontar.
  const pending = useRef<number | null>(null);
  const emit = useRef(onChange);
  emit.current = onChange;
  const last = Math.max(12, value ?? 0);
  const at = value == null ? 0 : value + 1;
  const [near, setNear] = useState(at);

  useEffect(() => {
    const el = ref.current!;
    if (Math.abs(el.scrollTop - at * H) > 2) {
      auto.current = at;
      el.scrollTo({ top: at * H, behavior: mounted.current && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
    }
    mounted.current = true;
  }, [at]);
  useEffect(
    () => () => {
      clearTimeout(settle.current);
      if (pending.current != null) emit.current(pending.current);
    },
    [],
  );

  function onScroll() {
    const el = ref.current!;
    const i = Math.round(el.scrollTop / H);
    if (i !== near) {
      setNear(i);
      navigator.vibrate?.(4);
    }
    if (auto.current == null) pending.current = i === at ? null : Math.max(0, i - 1);
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      auto.current = null;
      pending.current = null;
      const k = Math.round(el.scrollTop / H);
      if (k === at) return;
      if (k === 0) el.scrollTo({ top: H, behavior: "smooth" });
      onChange(Math.max(0, k - 1));
    }, 110);
  }

  return (
    <div
      ref={ref}
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={last}
      aria-valuenow={value ?? undefined}
      aria-valuetext={value == null ? "Sin pronosticar" : String(value)}
      onScroll={onScroll}
      onPointerDown={() => void (auto.current = null)}
      onWheel={() => void (auto.current = null)}
      onKeyDown={(e) => {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault();
        onChange(Math.min(last, Math.max(0, (value ?? (e.key === "ArrowUp" ? 0 : 1)) + (e.key === "ArrowUp" ? 1 : -1))));
      }}
      className="goal-wheel relative w-full cursor-ns-resize overflow-y-scroll rounded-3xl"
      style={{ height: H * 2.6, paddingBlock: H * 0.8 }}
    >
      {Array.from({ length: last + 2 }, (_, i) => (
        <button
          key={i}
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={() => i > 0 && onChange(i - 1)}
          style={{ height: H }}
          className={cn("grid w-full place-items-center font-display text-7xl tabular leading-none transition-[transform,opacity] duration-150 ease-snap", i === near ? "scale-100 opacity-100" : "scale-[0.6] opacity-35")}
        >
          {i ? i - 1 : "–"}
        </button>
      ))}
    </div>
  );
}
