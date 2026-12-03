import { usersSearch } from "@/lib/v2/ops";
import { banAction, deleteUserAction } from "../actions";
import { Card, ago, btn, btnDanger, input } from "../ui";

export const dynamic = "force-dynamic";

export default async function UsersAdmin({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").slice(0, 80);
  const list = await usersSearch(q);
  return (
    <Card title="Usuarios">
      <form className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="Email o apodo" className={`${input} flex-1`} />
        <button className="rounded-md bg-[var(--color-arena)] px-4 text-sm font-semibold text-white">Buscar</button>
      </form>
      <ul className="grid gap-2">
        {list.map((u) => (
          <li key={u.id} className="grid gap-2 rounded-xl border border-[var(--color-border)] p-3 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="min-w-0">
                <b>{u.nickname ?? "—"}</b> <span className="text-xs text-[var(--color-muted-foreground)]">{u.email}</span>
                {u.role === "admin" && <span className="ml-1 font-mono text-[0.55rem] uppercase text-[var(--color-arena)]">admin</span>}
                {u.bannedAt && <span className="ml-1 font-mono text-[0.55rem] uppercase text-[var(--color-danger)]">baneado</span>}
              </span>
              <span className="text-xs text-[var(--color-muted-foreground)]">
                alta {ago(u.createdAt)} · visto {ago(u.lastSeenAt)} · {u.pools} quinielas
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <form action={banAction}>
                <input type="hidden" name="userId" value={u.id} />
                <input type="hidden" name="banned" value={u.bannedAt ? "0" : "1"} />
                <button className={u.bannedAt ? btn : btnDanger}>{u.bannedAt ? "Quitar baneo" : "Banear"}</button>
              </form>
              <details>
                <summary className="cursor-pointer text-xs text-[var(--color-muted-foreground)]">Borrar cuenta…</summary>
                <form action={deleteUserAction} className="mt-2 flex gap-2">
                  <input type="hidden" name="userId" value={u.id} />
                  <input name="confirm" placeholder="Escribe BORRAR" className={`${input} w-36`} />
                  <button className={btnDanger}>Borrar</button>
                </form>
              </details>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
