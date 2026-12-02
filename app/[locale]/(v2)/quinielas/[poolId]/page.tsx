import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPoolForMember, poolRanking } from "@/lib/v2/pools";
import { departmentRanking } from "@/lib/v2/pool-admin";
import { canUse } from "@/lib/v2/rules";
import { currentRound, seasonRounds } from "@/lib/v2/predictions";
import { InviteBox } from "./invite-box";

export const metadata = { robots: { index: false } };

export default async function PoolPage({ params }: { params: Promise<{ poolId: string }> }) {
  const me = await requireUser();
  const poolId = Number((await params).poolId);
  const data = Number.isInteger(poolId) ? await getPoolForMember(me.id, poolId) : null;
  if (!data) notFound();
  const { pool, season, competition, memberLimit, role, tier } = data;

  const showDepts = canUse(tier, "departments");
  const [ranking, rounds, depts] = await Promise.all([poolRanking(pool.id), seasonRounds(season.id), showDepts ? departmentRanking(pool.id) : []]);
  const round = currentRound(rounds);
  const host = (await headers()).get("host") ?? "quinifut.com";
  const inviteUrl = `${host.startsWith("localhost") ? "http" : "https"}://${host}/i/${pool.joinCode}`;

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <Link href="/quinielas" className="text-xs text-[var(--color-muted-foreground)] hover:underline">← Mis quinielas</Link>
        <h1 className="text-2xl font-black">{pool.name}</h1>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          {competition.name} · {season.name} · {pool.mode === "marcador" ? "Marcador" : "Solo ganador"} · {ranking.length}
          {memberLimit ? `/${memberLimit}` : ""} miembros
          {(role === "owner" || role === "admin") && (
            <>
              {" · "}<Link className="underline" href={`/quinielas/${pool.id}/ajustes`}>Ajustes</Link>
              {" · "}<Link className="underline" href={`/quinielas/${pool.id}/plan`}>Ampliar</Link>
            </>
          )}
        </p>
      </div>

      {canUse(tier, "announcement") && pool.announcement && (
        <p className="whitespace-pre-line rounded-lg border border-[var(--color-arena)]/40 bg-[color-mix(in_oklch,var(--color-arena)_6%,transparent)] px-4 py-3 text-sm">
          {pool.announcement}
        </p>
      )}

      {round && (
        <Button asChild size="lg">
          <Link href={`/quinielas/${pool.id}/jornada/${round.slug}`}>Pronosticar · {round.name}</Link>
        </Button>
      )}

      <Card>
        <CardHeader><CardTitle>Ranking</CardTitle></CardHeader>
        <CardContent>
          <ol className="grid gap-1">
            {ranking.map((r, i) => (
              <li
                key={r.userId}
                className={`flex items-center justify-between rounded-md px-3 py-2 ${r.userId === me.id ? "bg-[var(--color-surface-2)] font-semibold" : ""}`}
              >
                <span className="flex items-center gap-3">
                  <span className="w-6 text-right tabular-nums text-[var(--color-muted-foreground)]">{r.rank ?? i + 1}</span>
                  <span className="truncate">{r.nickname ?? r.email.split("@")[0]}</span>
                </span>
                <span className="tabular-nums">
                  {r.points} pts {r.exactCount > 0 && <span className="text-xs text-[var(--color-muted-foreground)]">· {r.exactCount} exactos</span>}
                </span>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {depts.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Departamentos</CardTitle></CardHeader>
          <CardContent>
            <p className="mb-2 text-xs text-[var(--color-muted-foreground)]">Media de puntos de sus miembros activos.</p>
            <ol className="grid gap-1">
              {depts.map((d, i) => (
                <li key={d.departmentId} className="flex justify-between rounded-md px-3 py-1.5 text-sm">
                  <span>{i + 1}. {d.name} <span className="text-xs text-[var(--color-muted-foreground)]">({d.members})</span></span>
                  <b className="tabular-nums">{d.avg} pts</b>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      <InviteBox code={pool.joinCode} url={inviteUrl} />
    </div>
  );
}
