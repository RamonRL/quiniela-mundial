"use client";

import Link from "next/link";
import { useState } from "react";
import { Award, ChevronDown, ChevronUp, Crown, Medal } from "lucide-react";
import { TablePagination } from "@/components/ranking/table-pagination";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn, initials } from "@/lib/utils";

export type RankRow = {
  userId: string;
  nickname: string | null;
  email: string;
  avatarUrl: string | null;
  points: number;
  exactCount: number;
  hitCount: number;
  rank: number | null;
  prevRank: number | null;
};

const nameOf = (r: RankRow) => r.nickname || r.email.split("@")[0];

/** ▲3 / ▼1 respecto al puesto anterior (nada si no cambió). */
export function RankMove({ rank, prevRank, className }: { rank: number | null; prevRank: number | null; className?: string }) {
  if (!rank || !prevRank || rank === prevRank) return null;
  const up = rank < prevRank;
  const Icon = up ? ChevronUp : ChevronDown;
  return (
    <span
      title={up ? `Sube ${prevRank - rank}` : `Baja ${rank - prevRank}`}
      className={cn("inline-flex items-center font-mono text-[0.65rem] font-semibold tabular", up ? "text-[var(--color-pitch)]" : "text-[var(--color-danger)]", className)}
    >
      <Icon className="size-3.5" />
      {Math.abs(prevRank - rank)}
    </span>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px w-6 bg-[var(--color-arena)]" />
      <h2 className="font-mono text-[0.6rem] uppercase tracking-[0.32em] text-[var(--color-muted-foreground)]">{children}</h2>
      <span className="h-px flex-1 bg-[var(--color-border)]" />
    </div>
  );
}

const PODIUM = {
  1: {
    height: "pt-0 sm:min-h-[21rem]",
    border: "border-[var(--color-arena)]/60 bg-[color-mix(in_oklch,var(--color-arena)_4%,var(--color-surface))]",
    accent: "text-[var(--color-arena)] glow-arena",
    icon: Crown,
    iconClass: "text-[var(--color-arena)]",
    ring: "ring-4 ring-[var(--color-arena)]",
    label: "Oro",
    avatar: "size-16 sm:size-36",
  },
  2: {
    height: "sm:min-h-[18.5rem]",
    border: "border-[var(--color-border-strong)] bg-[color-mix(in_oklch,var(--color-foreground)_3%,var(--color-surface))]",
    accent: "text-[var(--color-foreground)]",
    icon: Medal,
    iconClass: "text-[var(--color-foreground)]/70",
    ring: "ring-2 ring-[var(--color-border-strong)]",
    label: "Plata",
    avatar: "size-14 sm:size-28",
  },
  3: {
    height: "sm:min-h-[17rem]",
    border: "border-[var(--color-border)] bg-[var(--color-surface)]",
    accent: "text-[color-mix(in_oklch,var(--color-arena)_50%,var(--color-muted-foreground))]",
    icon: Award,
    iconClass: "text-[color-mix(in_oklch,var(--color-arena)_50%,var(--color-muted-foreground))]",
    ring: "ring-2 ring-[color-mix(in_oklch,var(--color-arena)_40%,var(--color-border-strong))]",
    label: "Bronce",
    avatar: "size-12 sm:size-24",
  },
} as const;

const order = { 1: "order-2", 2: "order-1", 3: "order-3" } as const;

function PodiumCard({ pos, row, href, isMe }: { pos: 1 | 2 | 3; row: RankRow; href: string; isMe: boolean }) {
  // Tamaño por puesto en el podio; medalla por posición real (empates).
  const l = { ...PODIUM[pos], ...(() => { const m = PODIUM[Math.min(3, row.rank ?? pos) as 1 | 2 | 3]; return { icon: m.icon, iconClass: m.iconClass, label: m.label, accent: m.accent, ring: m.ring }; })() };
  const Icon = l.icon;
  return (
    <Link
      href={href}
      className={cn(
        "rise-in group relative flex flex-col overflow-hidden rounded-xl border p-3 transition-all sm:p-5 hover:-translate-y-0.5 hover:shadow-[var(--shadow-elev-2)]",
        order[pos],
        l.height,
        l.border,
        isMe && "ring-2 ring-[var(--color-arena)]/40 ring-offset-2 ring-offset-[var(--color-bg)]",
      )}
    >
      {pos === 1 && <div className="halftone pointer-events-none absolute inset-0 opacity-[0.07]" aria-hidden />}
      <span className={cn("relative font-display leading-none tabular", pos === 1 ? "text-4xl sm:text-7xl" : "text-3xl sm:text-6xl", l.accent)}>{row.rank ?? pos}</span>
      <div className="absolute right-2 top-2 flex flex-col items-end gap-1 sm:right-4 sm:top-4">
        <Icon className={cn("size-5 sm:size-6", l.iconClass)} />
        <span className={cn("hidden font-mono text-[0.55rem] uppercase tracking-[0.28em] sm:inline", l.iconClass)}>{l.label}</span>
      </div>
      <div className="relative flex flex-1 flex-col items-center justify-center gap-2 py-2 sm:gap-3 sm:py-3">
        <Avatar className={cn("border-2 border-[var(--color-border-strong)]", l.avatar, l.ring)}>
          {row.avatarUrl ? <AvatarImage src={row.avatarUrl} alt="" /> : null}
          <AvatarFallback className="font-display text-3xl tracking-tight">{initials(nameOf(row))}</AvatarFallback>
        </Avatar>
        <div className="max-w-full px-2 text-center">
          <p className={cn("truncate font-display tracking-tight", pos === 1 ? "text-base sm:text-2xl" : "text-sm sm:text-xl")}>{nameOf(row)}</p>
          {isMe && <p className="mt-0.5 font-mono text-[0.6rem] uppercase tracking-[0.32em] text-[var(--color-arena)]">Tú</p>}
        </div>
      </div>
      <div className="relative flex items-end justify-between gap-2 border-t border-dashed border-[var(--color-border)] pt-3">
        <div>
          <p className="hidden font-mono text-[0.6rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)] sm:block">Puntos</p>
          <p className={cn("font-display tabular tracking-tight", pos === 1 ? "text-3xl sm:text-5xl" : "text-2xl sm:text-4xl", l.accent)}>{row.points}</p>
        </div>
        <div className="text-right font-mono text-[0.6rem] uppercase tracking-[0.18em] text-[var(--color-muted-foreground)]">
          <p className="hidden sm:block">{row.exactCount} exactos</p>
          <RankMove rank={row.rank} prevRank={row.prevRank} />
        </div>
      </div>
    </Link>
  );
}

export function Podium({ rows, meId, playerBase }: { rows: RankRow[]; meId: string; playerBase: string }) {
  const top = rows.slice(0, 3);
  return (
    <section className="grid grid-cols-3 items-end gap-2 sm:gap-3">
      {([1, 2, 3] as const).map((pos) => {
        const r = top[pos - 1];
        if (!r)
          return <div key={pos} className={cn("rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)]/50", order[pos], pos === 1 ? "h-40 sm:h-48" : pos === 2 ? "h-32 sm:h-40" : "h-28 sm:h-36")} />;
        return <PodiumCard key={r.userId} pos={pos} row={r} href={`${playerBase}/${r.userId}`} isMe={r.userId === meId} />;
      })}
    </section>
  );
}

/** "Mi posición": solo si no estoy en el podio. */
export function MyPosition({ rows, meId, href }: { rows: RankRow[]; meId: string; href: string }) {
  const i = rows.findIndex((r) => r.userId === meId);
  if (i < 3) return null;
  const me = rows[i];
  const lead = (rows[0]?.points ?? 0) - me.points;
  const pct = rows[0]?.points ? Math.round((me.points / rows[0].points) * 100) : 0;
  return (
    <Link
      href={href}
      className="group grid gap-3 rounded-xl border border-[var(--color-arena)]/30 bg-[color-mix(in_oklch,var(--color-arena)_6%,var(--color-surface))] p-4 transition hover:border-[var(--color-arena)]"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="font-display text-5xl tabular text-[var(--color-arena)] glow-arena">#{String(me.rank ?? i + 1).padStart(2, "0")}</span>
          <div>
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.32em] text-[var(--color-muted-foreground)]">Tu posición</p>
            <p className="flex items-center gap-2 font-display text-xl tracking-tight">
              {nameOf(me)} <RankMove rank={me.rank} prevRank={me.prevRank} />
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-[var(--color-muted-foreground)]">{lead > 0 ? `A ${lead} del líder` : "Empatado"}</p>
          <p className="font-display text-3xl tabular">{me.points}</p>
        </div>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--color-surface-2)]" aria-hidden>
        <div className="h-full rounded-full bg-[var(--color-arena)] shadow-[var(--shadow-arena)]" style={{ width: `${pct}%` }} />
      </div>
    </Link>
  );
}

const PAGE = 15;

export function Standings({ rows, meId, playerBase }: { rows: RankRow[]; meId: string; playerBase: string }) {
  const [page, setPage] = useState(() => Math.max(1, Math.ceil((rows.findIndex((r) => r.userId === meId) + 1) / PAGE)));
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE));
  const items = rows.slice((page - 1) * PAGE, page * PAGE);
  return (
    <section className="space-y-3">
      <SectionTitle>Clasificación completa</SectionTitle>
      <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="grid grid-cols-[52px_1fr_64px] gap-2 border-b border-[var(--color-border)] bg-[var(--color-surface-2)] px-4 py-2.5 font-mono text-[0.6rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)] sm:grid-cols-[52px_1fr_64px_64px_64px]">
          <span>Pos</span>
          <span>Participante</span>
          <span className="text-right">Pts</span>
          <span className="hidden text-right sm:inline">Exactos</span>
          <span className="hidden text-right sm:inline">Aciertos</span>
        </div>
        <ul>
          {items.map((r) => {
            const isMe = r.userId === meId;
            const pos = r.rank;
            return (
              <li key={r.userId}>
                <Link
                  href={`${playerBase}/${r.userId}`}
                  className={cn(
                    "grid grid-cols-[52px_1fr_64px] items-center gap-2 border-b border-[var(--color-border)] px-4 py-3 transition last:border-b-0 hover:bg-[var(--color-surface-2)] sm:grid-cols-[52px_1fr_64px_64px_64px]",
                    isMe && "bg-[color-mix(in_oklch,var(--color-arena)_6%,transparent)]",
                  )}
                >
                  <span className={cn("font-display text-2xl tabular", pos && pos <= 3 ? "text-[var(--color-arena)] glow-arena" : "text-[var(--color-muted-foreground)]")}>
                    {pos ? String(pos).padStart(2, "0") : "–"}
                  </span>
                  <span className="flex min-w-0 items-center gap-3">
                    <Avatar className="size-8 border border-[var(--color-border)]">
                      {r.avatarUrl ? <AvatarImage src={r.avatarUrl} alt="" /> : null}
                      <AvatarFallback>{initials(nameOf(r))}</AvatarFallback>
                    </Avatar>
                    <span className="truncate text-sm font-medium">{nameOf(r)}</span>
                    {isMe && <span className="rounded-full bg-[var(--color-arena)] px-2 py-0.5 font-mono text-[0.55rem] uppercase tracking-[0.2em] text-white">Tú</span>}
                    <RankMove rank={r.rank} prevRank={r.prevRank} />
                  </span>
                  <span className="text-right font-display text-xl tabular">{r.points}</span>
                  <span className="hidden text-right text-sm tabular text-[var(--color-muted-foreground)] sm:inline">{r.exactCount}</span>
                  <span className="hidden text-right text-sm tabular text-[var(--color-muted-foreground)] sm:inline">{r.hitCount}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      {totalPages > 1 && <TablePagination page={page} totalPages={totalPages} onPageChange={setPage} />}
    </section>
  );
}
