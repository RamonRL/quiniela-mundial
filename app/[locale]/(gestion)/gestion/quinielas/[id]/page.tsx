import Link from "next/link";
import { notFound } from "next/navigation";
import { poolDetail } from "@/lib/v2/ops";
import { deletePoolAction, grantTierAction, renamePoolAction, revokeTierAction } from "../../actions";
import { Card, ago, btn, btnDanger, btnPrimary, input } from "../../ui";

export const dynamic = "force-dynamic";

export default async function PoolAdminDetail({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const d = Number.isInteger(id) ? await poolDetail(id) : null;
  if (!d) notFound();
  const { pool } = d;
  return (
    <>
      <Link href="/gestion/quinielas" className="text-xs text-[var(--color-muted-foreground)] hover:underline">
        ← Quinielas
      </Link>
      <Card title={`Quiniela #${pool.id}`}>
        <p className="font-display text-3xl">{pool.name}</p>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          {d.competition} · {d.season} · {pool.mode} · {pool.deadlineMode} · código {pool.joinCode} · creada {ago(pool.createdAt)}
        </p>
        <form action={renamePoolAction} className="flex flex-wrap gap-2">
          <input type="hidden" name="poolId" value={pool.id} />
          <input name="name" defaultValue={pool.name} className={`${input} min-w-0 flex-1`} />
          <button className={btn}>Renombrar</button>
        </form>
      </Card>

      <Card title="Pases">
        <ul className="grid gap-2 text-sm">
          {d.entitlements.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-2">
              <span>
                <b>{e.tier}</b> · {e.source} · {e.externalId} · <span className={e.status === "active" ? "text-[var(--color-pitch)]" : "text-[var(--color-muted-foreground)]"}>{e.status}</span>
              </span>
              {e.status === "active" && (
                <form action={revokeTierAction}>
                  <input type="hidden" name="entitlementId" value={e.id} />
                  <input type="hidden" name="poolId" value={pool.id} />
                  <button className={btnDanger}>Revocar</button>
                </form>
              )}
            </li>
          ))}
          {d.entitlements.length === 0 && <li className="text-[var(--color-muted-foreground)]">Gratis.</li>}
        </ul>
        <form action={grantTierAction} className="flex flex-wrap gap-2">
          <input type="hidden" name="poolId" value={pool.id} />
          <select name="tier" className={input}>
            {["team-20", "team-50", "team-100", "team-250", "enterprise"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input name="reference" placeholder="FAC-2027-001 o motivo" required minLength={3} className={`${input} min-w-0 flex-1`} />
          <button className={btnPrimary}>Conceder</button>
        </form>
      </Card>

      <Card title={`Miembros (${d.members.length})`}>
        <ul className="grid gap-1 text-sm">
          {d.members.map((m) => (
            <li key={m.userId} className="flex justify-between gap-2">
              <span className="truncate">
                {m.nickname ?? "—"} <span className="text-xs text-[var(--color-muted-foreground)]">{m.email}</span>
              </span>
              <span className="text-xs text-[var(--color-muted-foreground)]">{m.role}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Zona peligrosa">
        <p className="text-xs text-[var(--color-muted-foreground)]">Borra la quiniela con sus pronósticos, puntos y chat. No se puede deshacer. Escribe {pool.id} para confirmar.</p>
        <form action={deletePoolAction} className="flex flex-wrap gap-2">
          <input type="hidden" name="poolId" value={pool.id} />
          <input name="confirm" placeholder={String(pool.id)} className={`${input} w-28`} />
          <button className={btnDanger}>Borrar quiniela</button>
        </form>
      </Card>
    </>
  );
}
