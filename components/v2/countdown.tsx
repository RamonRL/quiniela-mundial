"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Cuenta atrás: por segundos solo el último día, que es cuando importa. */
export function Countdown({ to, className }: { to: string; className?: string }) {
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
    <span suppressHydrationWarning className={cn("font-display text-2xl tabular", left < 3_600_000 && "text-[var(--color-arena)]", className)}>
      {fast ? `${two(Math.floor(s / 3600))}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}` : days === 1 ? "1 día" : `${days} días`}
    </span>
  );
}
