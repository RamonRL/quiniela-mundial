import Link from "next/link";
import { poolsForAdmin } from "@/lib/v2/admin";
import { Card, input } from "../ui";

export const dynamic = "force-dynamic";

export default async function PoolsAdmin({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").slice(0, 60);
  const list = await poolsForAdmin(q);
  return (
    <Card title="Quinielas">
      <form className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="Nombre o código" className={`${input} flex-1`} />
        <button className="rounded-md bg-[var(--color-arena)] px-4 text-sm font-semibold text-white">Buscar</button>
      </form>
      <ul className="divide-y divide-[var(--color-border)] overflow-hidden rounded-xl border border-[var(--color-border)]">
        {list.map((p) => (
          <li key={p.id}>
            <Link href={`/gestion/quinielas/${p.id}`} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm hover:bg-[var(--color-surface-2)]">
              <span className="min-w-0">
                <b className="truncate">{p.name}</b> <span className="font-mono text-xs text-[var(--color-muted-foreground)]">#{p.id} · {p.joinCode}</span>
              </span>
              <span className="text-xs text-[var(--color-muted-foreground)]">
                {p.members} miembros{p.tiers ? ` · ${p.tiers}` : ""}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
