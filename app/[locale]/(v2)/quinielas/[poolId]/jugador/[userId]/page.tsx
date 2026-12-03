import Link from "next/link";
import { notFound } from "next/navigation";
import { Crown, Target } from "lucide-react";
import { EmptyState } from "@/components/shell/empty-state";
import { Crest } from "@/components/v2/crest";
import { RankMove } from "@/components/v2/ranking";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { requireUser } from "@/lib/auth/guards";
import { playerProfile } from "@/lib/v2/player";
import { getPoolForMember } from "@/lib/v2/pools";
import { cn, initials } from "@/lib/utils";

export const metadata = { title: "Participante", robots: { index: false } };

type Props = { params: Promise<{ poolId: string; userId: string }> };

/** Barras de puntos por jornada (SVG propio, sin librería). */
function RoundChart({ data }: { data: { round: string; slug: string; points: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.points));
  const w = 28;
  const gap = 8;
  const h = 120;
  const width = data.length * (w + gap);
  return (
    <div className="overflow-x-auto pb-1">
      <svg viewBox={`0 0 ${width} ${h + 22}`} width={Math.max(width, 280)} height={h + 22} role="img" aria-label="Puntos por jornada" className="text-[var(--color-muted-foreground)]">
        {data.map((d, i) => {
          const bh = Math.max(2, (d.points / max) * h);
          const x = i * (w + gap);
          const best = d.points === max && max > 0;
          return (
            <g key={d.slug}>
              <title>{`${d.round}: ${d.points} pts`}</title>
              <rect x={x} y={h - bh} width={w} height={bh} rx={4} fill={best ? "var(--color-arena)" : "color-mix(in oklch, var(--color-arena) 35%, var(--color-surface-2))"} />
              <text x={x + w / 2} y={h - bh - 4} textAnchor="middle" fontSize="10" fill="currentColor" className="font-mono">
                {d.points}
              </text>
              <text x={x + w / 2} y={h + 15} textAnchor="middle" fontSize="9" fill="currentColor" className="font-mono">
                {d.slug.replace(/^jornada-/, "J")}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default async function PlayerPage({ params }: Props) {
  const me = await requireUser();
  const { poolId: raw, userId } = await params;
  const poolId = Number(raw);
  const data = Number.isInteger(poolId) ? await getPoolForMember(me.id, poolId) : null;
  if (!data || !/^[0-9a-f-]{36}$/i.test(userId)) notFound();
  const profile = await playerProfile(poolId, userId);
  if (!profile) notFound();
  const { who, perRound, recent, leaderPoints, members } = profile;
  const name = who.nickname || who.email.split("@")[0];
  const leader = who.rank === 1 && who.points > 0;
  const pct = leaderPoints ? Math.round((who.points / leaderPoints) * 100) : 0;
  const isMe = userId === me.id;
  const accuracy = recent.length ? Math.round((recent.filter((r) => r.points > 0).length / recent.length) * 100) : 0;
  const best = perRound.reduce<(typeof perRound)[number] | null>((b, r) => (!b || r.points > b.points ? r : b), null);

  return (
    <div className="grid gap-6">
      <Link href={`/quinielas/${poolId}/ranking`} className="text-xs text-[var(--color-muted-foreground)] hover:underline">
        ← Ranking de {data.pool.name}
      </Link>

      <section className={cn("rise-in relative overflow-hidden rounded-2xl border p-6", leader ? "border-[var(--color-arena)]/60" : "border-[var(--color-border)]", "bg-[var(--color-surface)]")}>
        <div className="spotlight pointer-events-none absolute inset-0 opacity-70" aria-hidden />
        <div className="halftone pointer-events-none absolute inset-0 opacity-[0.05]" aria-hidden />
        <div className="relative flex flex-wrap items-center gap-5">
          <Avatar className={cn("size-24 border-2 border-[var(--color-border-strong)]", leader && "ring-4 ring-[var(--color-arena)]")}>
            {who.avatarUrl ? <AvatarImage src={who.avatarUrl} alt="" /> : null}
            <AvatarFallback className="font-display text-3xl">{initials(name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 font-mono text-[0.65rem] uppercase tracking-[0.32em] text-[var(--color-muted-foreground)]">
              {leader && <Crown className="size-4 text-[var(--color-arena)]" />}
              {isMe ? "Tu perfil" : "Participante"}
            </p>
            <h1 className="truncate font-display text-4xl tracking-tight sm:text-5xl">{name}</h1>
            <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[var(--color-muted-foreground)]">
              #{who.rank ?? "–"} / {members} <RankMove rank={who.rank} prevRank={who.prevRank} />
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-[0.6rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)]">Puntos</p>
            <p className="font-display text-6xl tabular text-[var(--color-arena)] glow-arena">{who.points}</p>
          </div>
        </div>
        <div className="relative mt-5 grid gap-1.5">
          <div className="flex justify-between font-mono text-[0.6rem] uppercase tracking-[0.2em] text-[var(--color-muted-foreground)]">
            <span>Distancia al líder</span>
            <span>{leaderPoints - who.points > 0 ? `${leaderPoints - who.points} pts` : "Líder"}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[var(--color-surface-2)]">
            <div className="h-full rounded-full bg-[var(--color-arena)] shadow-[var(--shadow-arena)]" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-3">
        {[
          { label: "Exactos", value: who.exactCount },
          { label: "Partidos con puntos", value: who.hitCount },
          { label: "Mejor jornada", value: best ? `${best.points}` : "–", sub: best?.round },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
            <p className="font-mono text-[0.55rem] uppercase tracking-[0.24em] text-[var(--color-muted-foreground)]">{k.label}</p>
            <p className="font-display text-3xl tabular">{k.value}</p>
            {k.sub && <p className="truncate text-xs text-[var(--color-muted-foreground)]">{k.sub}</p>}
          </div>
        ))}
      </section>

      {perRound.length > 0 ? (
        <section className="grid gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <h2 className="font-mono text-[0.6rem] uppercase tracking-[0.32em] text-[var(--color-muted-foreground)]">Puntos por jornada</h2>
          <RoundChart data={perRound} />
        </section>
      ) : (
        <EmptyState icon={<Target className="size-6" />} title="Sin partidos puntuados" description="Aquí aparecerá su evolución jornada a jornada." />
      )}

      {recent.length > 0 && (
        <section className="grid gap-2">
          <h2 className="font-mono text-[0.6rem] uppercase tracking-[0.32em] text-[var(--color-muted-foreground)]">Últimos partidos {accuracy ? `· ${accuracy}% con puntos` : ""}</h2>
          <ul className="divide-y divide-[var(--color-border)] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            {recent.map((r) => (
              <li key={r.matchId} className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-2 px-3 py-2.5 text-sm">
                <span className="flex min-w-0 items-center justify-end gap-2 text-right">
                  <span className="truncate">{r.home}</span>
                  <Crest name={r.home} crestPath={r.homeCrest} color={r.homeColor} size={24} />
                </span>
                <span className="grid min-w-16 text-center">
                  <span className="font-display text-lg tabular">{r.homeScore}-{r.awayScore}</span>
                  <span className="font-mono text-[0.6rem] text-[var(--color-muted-foreground)]">
                    {r.pickOutcome ? `Dijo ${r.pickOutcome === "H" ? "local" : r.pickOutcome === "A" ? "visita" : "empate"}` : `Dijo ${r.pickHome}-${r.pickAway}`}
                  </span>
                </span>
                <span className="flex min-w-0 items-center gap-2">
                  <Crest name={r.away} crestPath={r.awayCrest} color={r.awayColor} size={24} />
                  <span className="truncate">{r.away}</span>
                </span>
                <span
                  className={cn(
                    "min-w-10 rounded-full px-2 py-0.5 text-center font-mono text-xs font-semibold tabular",
                    r.exact ? "bg-[var(--color-arena)] text-white shadow-[var(--shadow-arena)]" : r.points > 0 ? "bg-[color-mix(in_oklch,var(--color-pitch)_20%,transparent)] text-[var(--color-pitch)]" : "bg-[var(--color-surface-2)] text-[var(--color-muted-foreground)]",
                  )}
                >
                  +{r.points}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
