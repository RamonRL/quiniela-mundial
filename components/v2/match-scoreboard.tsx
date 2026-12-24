"use client";

import { useMemo } from "react";
import { Countdown } from "@/components/v2/countdown";
import { Crest } from "@/components/v2/crest";
import { useLiveRows } from "@/components/v2/use-live";
import { cn } from "@/lib/utils";

type Team = { name: string | null; crest: string | null; color: string | null };
const ENDED: Record<string, string> = { finished: "Final", postponed: "Aplazado", cancelled: "Cancelado" };

/** Marcador de la ficha pública: cuenta atrás → en vivo (live.json) → final. */
export function MatchScoreboard({
  match,
  home,
  away,
  liveUrl,
  label,
  tz,
}: {
  match: { id: number; kickoffAt: string; status: string; minute: number | null; score: { home: number; away: number } | null; pens: { home: number; away: number } | null };
  home: Team;
  away: Team;
  liveUrl: string | null;
  label: string;
  tz: string;
}) {
  const initial = useMemo(() => [match], [match]);
  const [m] = useLiveRows(initial, liveUrl);
  const live = m.status === "live";
  const when = new Intl.DateTimeFormat("es-MX", { timeZone: tz, weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }).format(new Date(m.kickoffAt));
  const score = m.score && (live || m.status === "finished") ? `${m.score.home}-${m.score.away}` : live ? "0-0" : null;

  const side = (t: Team) => (
    <div className="grid min-w-0 justify-items-center gap-3 text-center sm:gap-5">
      <Crest name={t.name} crestPath={t.crest} color={t.color} size={128} priority className="size-24! drop-shadow-xl sm:size-40!" />
      <span className="grid min-h-[2em] place-items-center text-balance break-words font-display text-2xl sm:min-h-0 sm:text-5xl">{t.name ?? "Por definir"}</span>
    </div>
  );

  return (
    <section
      key={live ? score : "fijo"}
      className={cn("plate relative grid gap-6 overflow-hidden rounded-3xl p-5 sm:gap-8 sm:p-10", live && "ring-2 ring-[var(--color-arena)]", live && score !== "0-0" && "goal-flash")}
      style={{ "--h": home.color, "--a": away.color, "--plate": "66%" } as React.CSSProperties}
    >
      <p className="text-center text-sm sm:text-base">
        <span className="block font-semibold">{label}</span>
        <span className="block text-[var(--color-foreground)]/75 first-letter:uppercase">{when}</span>
      </p>
      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2 sm:gap-8">
        {side(home)}
        <div className="grid h-24 min-w-16 content-center justify-items-center gap-1 text-center text-sm sm:h-40 sm:text-base">
          {score ? (
            <span className={cn("whitespace-nowrap font-display text-6xl tabular sm:text-9xl", live && "pop")}>{score}</span>
          ) : m.status === "scheduled" ? (
            <>
              <span>Empieza en</span>
              <Countdown to={m.kickoffAt} className="whitespace-nowrap sm:text-5xl" />
            </>
          ) : null}
          {live && (
            <span className="flex items-center gap-2 font-semibold">
              <span className="size-2.5 animate-pulse rounded-full bg-[var(--color-arena)]" /> {m.minute ? `${m.minute}'` : "En vivo"}
            </span>
          )}
          {ENDED[m.status] && <span className="font-semibold">{ENDED[m.status]}</span>}
          {match.pens && <span>Penales {match.pens.home}-{match.pens.away}</span>}
        </div>
        {side(away)}
      </div>
    </section>
  );
}
