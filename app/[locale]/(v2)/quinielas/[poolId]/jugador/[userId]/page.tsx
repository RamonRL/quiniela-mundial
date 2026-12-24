import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Crest } from "@/components/v2/crest";
import { Face, RankMove } from "@/components/v2/ranking";
import { Section } from "@/components/v2/section";
import { requireUser } from "@/lib/auth/guards";
import { playerProfile } from "@/lib/v2/player";
import { getPoolForMember, poolRanking } from "@/lib/v2/pools";
import { cn } from "@/lib/utils";

export const metadata = { title: "Participante", robots: { index: false } };

type Props = { params: Promise<{ poolId: string; userId: string }> };
const SAID = { H: "local", D: "empate", A: "visita" } as const;

export default async function PlayerPage({ params }: Props) {
  const me = await requireUser();
  const { poolId: raw, userId } = await params;
  const poolId = Number(raw);
  const data = Number.isInteger(poolId) ? await getPoolForMember(me.id, poolId) : null;
  if (!data || !/^[0-9a-f-]{36}$/i.test(userId)) notFound();
  const [profile, ranking] = await Promise.all([playerProfile(poolId, userId), poolRanking(poolId)]);
  if (!profile) notFound();
  const { who, perRound, recent, members } = profile;
  const isMe = userId === me.id;
  const myPoints = ranking.find((r) => r.userId === me.id)?.points ?? 0;
  const gap = who.points - myPoints;
  const versus = isMe
    ? who.rank === 1 && who.points > 0
      ? "Vas en la punta"
      : ranking[0] && ranking[0].points > who.points
        ? `A ${ranking[0].points - who.points} de ${ranking[0].name}`
        : null
    : gap === 0
      ? "Van empatados"
      : gap > 0
        ? `Te lleva ${gap} puntos`
        : `Le llevas ${-gap} puntos`;
  const max = Math.max(1, ...perRound.map((d) => d.points));
  const best = perRound.find((d) => d.points === max);

  return (
    <div className="grid gap-10">
      <div className="grid gap-5">
        <Link href={`/quinielas/${poolId}/ranking`} className="press -ml-2 flex h-11 w-fit items-center gap-1.5 px-2 text-sm font-semibold text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]">
          <ArrowLeft className="size-4" /> Ranking
        </Link>
        <header className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
          <Face row={who} className={cn("pop size-28 text-3xl sm:size-36", who.rank === 1 && who.points > 0 && "ring-4 ring-[var(--color-brand)] ring-offset-4 ring-offset-[var(--color-bg)]")} />
          <div className="grid min-w-0 gap-2">
            <h1 className="line-clamp-2 break-words font-display text-6xl sm:text-7xl">{who.name}</h1>
            <p className="flex flex-wrap items-center gap-x-3 text-lg text-[var(--color-muted-foreground)]">
              <span>
                {who.rank ? `${who.rank}º de ${members}` : `Sin puesto aún, de ${members}`}
              </span>
              <RankMove rank={who.rank} prevRank={who.prevRank} />
              {versus && <b className="text-[var(--color-foreground)]">{versus}</b>}
            </p>
          </div>
        </header>
        <dl className="grid grid-cols-3 divide-x divide-[var(--color-border)] rounded-2xl bg-[var(--color-surface)] py-5">
          {[
            ["Puntos", who.points],
            data.pool.mode === "marcador" ? ["Exactos", who.exactCount] : ["Aciertos", who.hitCount],
            ["Mejor jornada", best ? best.points : "–"],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse items-center gap-1 px-2 text-center">
              <dt className="text-sm text-[var(--color-muted-foreground)]">{k}</dt>
              <dd className="font-display text-5xl tabular !leading-none">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      {perRound.length > 0 ? (
        <Section title="Jornada a jornada">
          <ol className="no-scrollbar flex h-52 items-end gap-1.5 overflow-x-auto pt-6">
            {perRound.map((d, i) => (
              <li key={d.slug} className="grid h-full min-w-8 flex-1 grid-rows-[1fr_auto] gap-1.5 text-center" title={`${d.round}: ${d.points} puntos`}>
                <span className="flex flex-col justify-end gap-1">
                  <span className="text-sm font-semibold tabular">{d.points}</span>
                  <span
                    className={cn("podium-step block min-h-1 rounded-t-lg", d.points === max ? "bg-[var(--color-brand)]" : "bg-[var(--color-surface-3)]")}
                    style={{ height: `${(d.points / max) * 82}%`, "--i": Math.min(i, 12) / 2 } as React.CSSProperties}
                  />
                </span>
                <span className="text-xs text-[var(--color-muted-foreground)]">
                  <span className="sr-only">{d.round}</span>
                  <span aria-hidden>{d.slug.startsWith("jornada-") ? d.slug.slice(8) : d.round.split(" ").map((w) => w[0]).join("").toUpperCase()}</span>
                </span>
              </li>
            ))}
          </ol>
        </Section>
      ) : (
        <p className="rounded-2xl bg-[var(--color-surface)] p-6 text-[var(--color-muted-foreground)]">{isMe ? "Aquí verás tu evolución" : "Aquí se verá su evolución"} en cuanto termine el primer partido.</p>
      )}

      {recent.length > 0 && (
        <Section title="Últimos partidos">
          <ul className="grid gap-2 lg:grid-cols-2">
            {recent.map((r, i) => (
              <li
                key={r.matchId}
                className="plate stagger grid grid-cols-[auto_1fr_auto] items-center gap-4 rounded-2xl px-4 py-3"
                style={{ "--h": r.homeColor ?? undefined, "--a": r.awayColor ?? undefined, "--plate": r.points > 0 ? "38%" : "14%", "--i": i } as React.CSSProperties}
              >
                <span className="flex items-center gap-2">
                  <Crest name={r.home} crestPath={r.homeCrest} color={r.homeColor} size={36} />
                  <b className="min-w-12 text-center font-display text-2xl tabular">
                    {r.homeScore}-{r.awayScore}
                  </b>
                  <Crest name={r.away} crestPath={r.awayCrest} color={r.awayColor} size={36} />
                </span>
                <span className="text-sm text-[var(--color-foreground)]/75">
                  {isMe ? "Pusiste" : "Puso"} <b className="text-[var(--color-foreground)]">{r.pickOutcome ? SAID[r.pickOutcome as "H" | "D" | "A"] : `${r.pickHome}-${r.pickAway}`}</b>
                </span>
                <span className={cn("min-w-11 rounded-full px-3 py-1 text-center font-semibold tabular", r.exact ? "bg-[var(--color-brand)] text-white" : r.points > 0 ? "bg-[var(--color-foreground)] text-[var(--color-bg)]" : "text-[var(--color-muted-foreground)]")}>+{r.points}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
