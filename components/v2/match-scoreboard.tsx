"use client";

import { useEffect, useMemo, useState } from "react";
import { Crest } from "@/components/v2/crest";
import { useLiveRows } from "@/components/v2/use-live";
import { cn } from "@/lib/utils";

type Team = { name: string | null; crest: string | null; color: string | null };

/** Marcador de la ficha pública: cuenta atrás → en vivo (live.json) → final. */
export function MatchScoreboard({
  match,
  home,
  away,
  liveUrl,
  label,
}: {
  match: { id: number; kickoffAt: string; status: string; minute: number | null; score: { home: number; away: number } | null; pens: { home: number; away: number } | null };
  home: Team;
  away: Team;
  liveUrl: string | null;
  label: string;
}) {
  const initial = useMemo(() => [match], [match]);
  const [m] = useLiveRows(initial, liveUrl);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (m.status !== "scheduled") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [m.status]);
  const ms = Math.max(0, new Date(m.kickoffAt).getTime() - now);
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const min = Math.floor((ms % 3_600_000) / 60_000);
  const sec = Math.floor((ms % 60_000) / 1000);
  const live = m.status === "live";

  const Side = ({ t }: { t: Team }) => (
    <div className="grid min-w-0 justify-items-center gap-3 text-center">
      <Crest name={t.name} crestPath={t.crest} color={t.color} size={96} />
      <span className="line-clamp-2 font-display text-xl !leading-[1.1] tracking-tight sm:text-3xl">{t.name ?? "Por definir"}</span>
    </div>
  );

  return (
    <section className={cn("relative overflow-hidden rounded-2xl border bg-[var(--color-surface)] p-5 sm:p-8", live ? "border-[var(--color-arena)]/60 shadow-[var(--shadow-arena)]" : "border-[var(--color-border)]")}>
      <div aria-hidden className={cn("spotlight pointer-events-none absolute inset-0", live ? "opacity-100" : "opacity-60")} />
      <div aria-hidden className="pitch-grid pointer-events-none absolute inset-0 opacity-[0.06]" />
      <p className="relative mb-5 text-center font-mono text-[0.62rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)]">{label}</p>
      <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <Side t={home} />
        <div className="grid justify-items-center gap-1">
          {m.status === "scheduled" ? (
            <>
              <span suppressHydrationWarning className="font-display text-4xl leading-none tabular text-[var(--color-arena)] glow-arena sm:text-6xl">
                {d > 0 ? `${d}d ${h}h` : `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`}
              </span>
              <span className="font-mono text-[0.58rem] uppercase tracking-[0.24em] text-[var(--color-muted-foreground)]">Para el inicio</span>
            </>
          ) : (
            <>
              <span className={cn("font-display text-6xl leading-none tabular sm:text-8xl", live && "text-[var(--color-arena)] glow-arena")}>
                {m.score?.home ?? 0}-{m.score?.away ?? 0}
              </span>
              <span className={cn("flex items-center gap-1.5 font-mono text-[0.62rem] uppercase tracking-[0.24em]", live ? "text-[var(--color-arena)]" : "text-[var(--color-muted-foreground)]")}>
                {live && (
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--color-arena)] opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-[var(--color-arena)]" />
                  </span>
                )}
                {live ? `En vivo ${m.minute ? `${m.minute}'` : ""}` : m.status === "finished" ? "Final" : m.status === "postponed" ? "Aplazado" : "Cancelado"}
              </span>
              {match.pens && <span className="font-mono text-xs text-[var(--color-muted-foreground)]">Penales {match.pens.home}-{match.pens.away}</span>}
            </>
          )}
        </div>
        <Side t={away} />
      </div>
    </section>
  );
}
