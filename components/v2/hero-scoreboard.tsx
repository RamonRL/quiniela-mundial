"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Crest } from "@/components/v2/crest";
import { useLiveRows } from "@/components/v2/use-live";
import { Button } from "@/components/ui/button";
import { scorePick, type Mode, type Outcome } from "@/lib/scoring/quiniela";
import { cn } from "@/lib/utils";

type Team = { name: string; short: string | null; crest: string | null; color: string };
export type HeroMatch = {
  id: number;
  kickoffAt: string;
  status: string;
  minute: number | null;
  score: { home: number; away: number } | null;
  roundSlug: string;
  roundName: string;
  leg: number | null;
  home: Team;
  away: Team;
  pick: { home: number | null; away: number | null; outcome: Outcome | null } | null;
};

function useTick(ms: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

const pickLabel = (mode: Mode, p: HeroMatch["pick"]) =>
  !p ? null : mode === "marcador" ? (p.home != null ? `${p.home}-${p.away}` : null) : p.outcome ? { H: "Local", D: "Empate", A: "Visita" }[p.outcome] : null;

function Side({ team, align, big }: { team: Team; align: "start" | "end"; big: boolean }) {
  return (
    <div className={cn("flex min-w-0 flex-col items-center gap-2 text-center", align === "end" && "")}>
      <Crest name={team.name} crestPath={team.crest} color={team.color} size={big ? 72 : 48} />
      <span className={cn("line-clamp-2 max-w-full break-words font-display !leading-[1.1] tracking-tight", big ? "text-base sm:text-2xl" : "text-sm")}>{team.name}</span>
    </div>
  );
}

/** Marcador "de televisión": en vivo con glow y minuto; si no, cuenta atrás al siguiente. */
export function HeroScoreboard({ matches: initial, liveUrl, mode, tz, poolId }: { matches: HeroMatch[]; liveUrl: string | null; mode: Mode; tz: string; poolId: number }) {
  const matches = useLiveRows(initial, liveUrl);
  const now = useTick(1000);
  const live = matches.filter((m) => m.status === "live");
  const upcoming = matches.filter((m) => m.status === "scheduled" && new Date(m.kickoffAt).getTime() > now);
  const featured = live.length ? live.slice(0, 2) : upcoming.slice(0, 1);
  const rest = matches.filter((m) => !featured.includes(m)).slice(0, 4);
  const fmt = new Intl.DateTimeFormat("es-MX", { timeZone: tz, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  if (!featured.length) return null;
  const isLive = live.length > 0;

  return (
    <section data-tutorial-id="v2-hero" className={cn("relative overflow-hidden rounded-2xl border bg-[var(--color-surface)]", isLive ? "border-[var(--color-arena)]/60 shadow-[var(--shadow-arena)]" : "border-[var(--color-border)]")}>
      <div aria-hidden className={cn("spotlight pointer-events-none absolute inset-0", isLive ? "opacity-100" : "opacity-60")} />
      <div aria-hidden className="pitch-grid pointer-events-none absolute inset-0 opacity-[0.06]" />
      <div className="relative grid gap-5 p-5 sm:p-7">
        <div className="flex items-center justify-between font-mono text-[0.6rem] uppercase tracking-[0.24em] text-[var(--color-muted-foreground)]">
          <span className="flex items-center gap-2">
            {isLive ? (
              <>
                <span className="relative flex size-2.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--color-arena)] opacity-75" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-[var(--color-arena)]" />
                </span>
                <b className="text-[var(--color-arena)]">En vivo</b>
              </>
            ) : (
              "Próximo partido"
            )}
          </span>
          <span>{featured[0].roundName}</span>
        </div>

        {featured.map((m) => {
          const pick = m.pick && (mode === "marcador" ? m.pick.home != null && { home: m.pick.home!, away: m.pick.away! } : m.pick.outcome && { outcome: m.pick.outcome });
          const res = pick && m.score ? scorePick(mode, pick, m.score) : null;
          const t = parts(new Date(m.kickoffAt).getTime() - now);
          const label = pickLabel(mode, m.pick);
          return (
            <div key={m.id} className="grid gap-4">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                <Side team={m.home} align="start" big={featured.length === 1} />
                {m.status === "live" ? (
                  <div className="grid justify-items-center">
                    <span className="font-display text-6xl leading-none tabular text-[var(--color-arena)] glow-arena sm:text-7xl">
                      {m.score?.home ?? 0}-{m.score?.away ?? 0}
                    </span>
                    <span className="mt-1 font-mono text-xs text-[var(--color-arena)]">{m.minute ? `${m.minute}'` : "En juego"}</span>
                  </div>
                ) : (
                  <div className="grid justify-items-center gap-1">
                    <span suppressHydrationWarning className="flex items-baseline gap-1 font-display leading-none tabular">
                      {t.d > 0 && (
                        <>
                          <span className="text-4xl sm:text-5xl">{t.d}</span>
                          <span className="text-sm text-[var(--color-muted-foreground)]">d</span>
                        </>
                      )}
                      <span suppressHydrationWarning className="text-4xl text-[var(--color-arena)] glow-arena sm:text-5xl">
                        {String(t.h).padStart(2, "0")}:{String(t.m).padStart(2, "0")}
                        {t.d === 0 && <span suppressHydrationWarning className="text-2xl">:{String(t.s).padStart(2, "0")}</span>}
                      </span>
                    </span>
                    <span className="font-mono text-[0.6rem] uppercase tracking-[0.16em] text-[var(--color-muted-foreground)]">{fmt.format(new Date(m.kickoffAt))}</span>
                  </div>
                )}
                <Side team={m.away} align="end" big={featured.length === 1} />
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {label ? (
                  <p className="flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-bg)]/60 px-4 py-1.5 text-sm">
                    <span className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-[var(--color-muted-foreground)]">Tu pronóstico</span>
                    <b className="font-display text-lg tabular">{label}</b>
                    {res && (
                      <span className={cn("rounded-full px-2 font-mono text-xs font-semibold", res.points > 0 ? "bg-[var(--color-arena)] text-white" : "bg-[var(--color-surface-2)] text-[var(--color-muted-foreground)]")}>
                        +{res.points}
                      </span>
                    )}
                  </p>
                ) : m.status === "scheduled" ? (
                  <Button asChild>
                    <Link href={`/quinielas/${poolId}/jornada/${m.roundSlug}`}>Pronosticar este partido</Link>
                  </Button>
                ) : (
                  <p className="text-sm text-[var(--color-muted-foreground)]">No pronosticaste este partido.</p>
                )}
              </div>
            </div>
          );
        })}

        {rest.length > 0 && (
          <div className="-mx-5 flex snap-x gap-2 overflow-x-auto border-t border-dashed border-[var(--color-border)] px-5 pt-4 [scrollbar-width:none] sm:-mx-7 sm:px-7">
            {rest.map((m) => {
              const t = parts(new Date(m.kickoffAt).getTime() - now);
              return (
                <Link
                  key={m.id}
                  href={`/quinielas/${poolId}/jornada/${m.roundSlug}`}
                  className="flex shrink-0 snap-start items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)]/50 px-3 py-2 transition hover:border-[var(--color-arena)]/50"
                >
                  <Crest name={m.home.name} crestPath={m.home.crest} color={m.home.color} size={22} />
                  <span suppressHydrationWarning className="font-mono text-[0.62rem] tabular text-[var(--color-muted-foreground)]">
                    {m.status === "live" ? <b className="text-[var(--color-arena)]">{m.score?.home}-{m.score?.away}</b> : t.d > 0 ? `${t.d}d ${t.h}h` : `${t.h}h ${t.m}m`}
                  </span>
                  <Crest name={m.away.name} crestPath={m.away.crest} color={m.away.color} size={22} />
                  {!m.pick && m.status === "scheduled" && <span className="size-1.5 rounded-full bg-[var(--color-arena)]" title="Sin pronóstico" />}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
