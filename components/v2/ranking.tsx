"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn, initials } from "@/lib/utils";

export type RankRow = {
  userId: string;
  name: string;
  avatarUrl: string | null;
  points: number;
  exactCount: number;
  hitCount: number;
  rank: number | null;
  prevRank: number | null;
};

/** ▲3 / ▼1 respecto al puesto anterior (nada si no cambió). */
export function RankMove({ rank, prevRank, className }: { rank: number | null; prevRank: number | null; className?: string }) {
  if (!rank || !prevRank || rank === prevRank) return null;
  const up = rank < prevRank;
  const Icon = up ? ChevronUp : ChevronDown;
  return (
    <span className={cn("inline-flex items-center text-sm font-semibold tabular", up ? "text-[var(--color-success)]" : "text-[var(--color-danger)]", className)}>
      <Icon className={cn("size-4", up ? "digit-up" : "digit-down")} strokeWidth={3} />
      <span className="sr-only">{up ? "Sube" : "Baja"} </span>
      {Math.abs(prevRank - rank)}
    </span>
  );
}

/** Color estable por persona: se la reconoce de un vistazo aunque no tenga foto. */
const hue = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

export function Face({ row, className }: { row: { name: string; avatarUrl: string | null }; className?: string }) {
  return (
    <Avatar className={className}>
      {row.avatarUrl ? <AvatarImage src={row.avatarUrl} alt="" /> : null}
      <AvatarFallback className="text-[length:inherit] font-semibold text-white" style={{ background: `oklch(0.46 0.11 ${hue(row.name)})` }}>
        {initials(row.name)}
      </AvatarFallback>
    </Avatar>
  );
}

function Row({ r, isMe, href, detail = false, i = 0 }: { r: RankRow; isMe: boolean; href: string; detail?: boolean; i?: number }) {
  return (
    <Link
      href={href}
      style={{ "--i": i } as React.CSSProperties}
      className={cn(
        "press flex min-h-14 items-center gap-3 rounded-xl px-3 sm:px-4",
        isMe ? "bg-[var(--color-foreground)] text-[var(--color-bg)]" : "hover:bg-[var(--color-surface-2)]",
      )}
    >
      <span className={cn("w-8 shrink-0 text-center font-display text-2xl tabular", !isMe && r.rank !== 1 && "text-[var(--color-muted-foreground)]")}>{r.rank ?? "–"}</span>
      <Face row={r} className="size-9 shrink-0 text-xs" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-semibold">{r.name}</span>
          <RankMove rank={r.rank} prevRank={r.prevRank} />
        </span>
        {detail && r.points > 0 && (
          <span className={cn("block truncate text-xs", isMe ? "opacity-70" : "text-[var(--color-muted-foreground)]")}>
            {r.hitCount} con puntos{r.exactCount > 0 ? ` · ${r.exactCount} exactos` : ""}
          </span>
        )}
      </span>
      <span className="font-display text-2xl tabular">{r.points}</span>
    </Link>
  );
}

/** El ranking alrededor de mí: el podio y mis vecinos, con hueco si hay salto. */
export function RankAround({ rows, meId, playerBase }: { rows: RankRow[]; meId: string; playerBase: string }) {
  const me = rows.findIndex((r) => r.userId === meId);
  const keep = [...new Set([0, 1, 2, me - 1, me, me + 1])].filter((i) => i >= 0 && i < rows.length).sort((a, b) => a - b);
  return (
    <ol className="grid grid-cols-1 gap-0.5 rounded-2xl bg-[var(--color-surface)] p-1.5">
      {keep.map((i, k) => (
        <li key={rows[i].userId}>
          {k > 0 && i - keep[k - 1] > 1 && <span aria-hidden className="mx-auto my-1.5 block h-1 w-6 rounded-full bg-[var(--color-border-strong)]" />}
          <Row r={rows[i]} isMe={i === me} href={`${playerBase}/${rows[i].userId}`} />
        </li>
      ))}
    </ol>
  );
}

const STEP = {
  1: { order: "order-2", block: "h-32 sm:h-40 bg-[var(--color-brand)] text-white", face: "size-20 sm:size-28", delay: 5 },
  2: { order: "order-1", block: "h-22 sm:h-28 bg-[var(--color-surface-3)]", face: "size-16 sm:size-20", delay: 3 },
  3: { order: "order-3", block: "h-16 sm:h-20 bg-[var(--color-surface-2)]", face: "size-16 sm:size-20", delay: 1 },
} as const;

/** Podio de verdad: tres escalones que crecen del 3.º al 1.º. */
export function Podium({ rows, meId, playerBase }: { rows: RankRow[]; meId: string; playerBase: string }) {
  return (
    <section aria-label="Podio" className="mx-auto grid w-full max-w-2xl grid-cols-3 items-end gap-2 sm:gap-3">
      {([1, 2, 3] as const).map((pos) => {
        const r = rows[pos - 1];
        const s = STEP[pos];
        if (!r) return <div key={pos} className={cn("rounded-t-2xl opacity-40", s.order, s.block)} />;
        return (
          <Link key={r.userId} href={`${playerBase}/${r.userId}`} className={cn("press group grid min-w-0 justify-items-center", s.order)}>
            <span className="stagger grid w-full min-w-0 justify-items-center gap-2 pb-3 text-center" style={{ "--i": s.delay + 2 } as React.CSSProperties}>
              <Face row={r} className={cn("text-xl", s.face, r.userId === meId && "ring-4 ring-[var(--color-foreground)] ring-offset-2 ring-offset-[var(--color-bg)]")} />
              <span className="w-full truncate px-1 text-sm font-semibold sm:text-base">{r.userId === meId ? "Tú" : r.name}</span>
            </span>
            <span className={cn("podium-step grid w-full content-start justify-items-center rounded-t-2xl pt-3", s.block)} style={{ "--i": s.delay } as React.CSSProperties}>
              <span className={cn("font-display tabular !leading-none", pos === 1 ? "text-5xl sm:text-6xl" : "text-3xl sm:text-4xl")}>{r.points}</span>
              <span className="text-xs opacity-80">
                {r.rank ?? pos}º {r.rank !== pos ? "empate" : "lugar"}
              </span>
            </span>
          </Link>
        );
      })}
    </section>
  );
}

const PAGE = 60;

/** Lista completa. Mi fila se queda pegada abajo mientras no esté a la vista. */
export function Standings({ rows, meId, playerBase }: { rows: RankRow[]; meId: string; playerBase: string }) {
  const at = rows.findIndex((r) => r.userId === meId);
  const [shown, setShown] = useState(PAGE);
  const [seen, setSeen] = useState(true);
  const mine = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const el = mine.current;
    if (!el) return setSeen(false);
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: "0px 0px -80px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);
  return (
    <section aria-label="Clasificación completa" className="relative grid min-w-0 grid-cols-1 gap-3">
      <ol className="grid grid-cols-1 gap-0.5 rounded-2xl bg-[var(--color-surface)] p-1.5">
        {rows.slice(0, shown).map((r, i) => (
          <li key={r.userId} ref={i === at ? mine : undefined}>
            <Row r={r} isMe={i === at} href={`${playerBase}/${r.userId}`} detail />
          </li>
        ))}
      </ol>
      {shown < rows.length && (
        <Button type="button" variant="secondary" onClick={() => setShown((n) => n + PAGE)}>
          Ver más
        </Button>
      )}
      {at >= 0 && (
        <div
          aria-hidden={seen}
          inert={seen}
          className={cn("sticky bottom-[calc(env(safe-area-inset-bottom)+4.75rem)] z-10 rounded-xl shadow-[var(--shadow-elev-2)] transition-[transform,opacity] duration-200 ease-snap lg:bottom-4", seen && "pointer-events-none translate-y-3 opacity-0")}
        >
          <Row r={rows[at]} isMe href={`${playerBase}/${meId}`} detail />
        </div>
      )}
    </section>
  );
}
