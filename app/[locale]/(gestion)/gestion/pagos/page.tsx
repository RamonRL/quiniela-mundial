import Link from "next/link";
import { entitlementsList, leadsList, paymentEventsList } from "@/lib/v2/ops";
import { Card, ago } from "../ui";

export const dynamic = "force-dynamic";

export default async function PaymentsAdmin() {
  const [ents, events, leads] = await Promise.all([entitlementsList(), paymentEventsList(), leadsList()]);
  return (
    <>
      <Card title="Pases (entitlements)">
        <ul className="divide-y divide-[var(--color-border)] text-sm">
          {ents.map(({ e, poolName }) => (
            <li key={e.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span>
                <b>{e.tier}</b> · {e.poolId ? <Link className="underline" href={`/gestion/quinielas/${e.poolId}`}>{poolName ?? `#${e.poolId}`}</Link> : "—"}
              </span>
              <span className="text-xs text-[var(--color-muted-foreground)]">
                {e.source} · {e.externalId} · {e.status} · {ago(e.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Eventos de Paddle">
        <ul className="divide-y divide-[var(--color-border)] font-mono text-xs">
          {events.map((ev) => (
            <li key={ev.eventId} className="flex flex-wrap justify-between gap-2 py-1.5">
              <span>{ev.type}</span>
              <span className="text-[var(--color-muted-foreground)]">
                {ev.txn ?? ""} {ev.total ? `${(Number(ev.total) / 100).toFixed(2)} ${ev.currency}` : ""} · {ago(ev.processedAt)}
              </span>
            </li>
          ))}
          {events.length === 0 && <li className="text-[var(--color-muted-foreground)]">Sin eventos.</li>}
        </ul>
      </Card>
      <Card title="Leads (empresas y grupos grandes)">
        <ul className="grid gap-2 text-sm">
          {leads.map((l) => (
            <li key={l.id} className="rounded-xl border border-[var(--color-border)] p-3">
              <p>
                <b>{l.name}</b> {l.company ? `· ${l.company}` : ""} · <a className="underline" href={`mailto:${l.email}`}>{l.email}</a>
              </p>
              <p className="text-xs text-[var(--color-muted-foreground)]">
                {l.expectedMembers ? `${l.expectedMembers} personas · ` : ""}
                {l.status} · {ago(l.createdAt)}
              </p>
              {l.message && <p className="mt-1 whitespace-pre-wrap text-xs">{l.message}</p>}
            </li>
          ))}
          {leads.length === 0 && <li className="text-[var(--color-muted-foreground)]">Sin leads.</li>}
        </ul>
      </Card>
    </>
  );
}
