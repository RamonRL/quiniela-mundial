import Link from "next/link";
import { recentChat } from "@/lib/v2/ops";
import { banAction, deleteMessageAction } from "../actions";
import { Card, ago, btn, btnDanger } from "../ui";

export const dynamic = "force-dynamic";

export default async function ChatAdmin() {
  const list = await recentChat();
  return (
    <Card title="Últimos mensajes de todas las quinielas">
      <ul className="grid gap-2">
        {list.map((m) => (
          <li key={m.id} className="grid gap-1.5 rounded-xl border border-[var(--color-border)] p-3 text-sm">
            <p className="text-xs text-[var(--color-muted-foreground)]">
              <b className="text-[var(--color-foreground)]">{m.nickname ?? "?"}</b> en{" "}
              <Link className="underline" href={`/gestion/quinielas/${m.poolId}`}>
                {m.poolName}
              </Link>{" "}
              · {ago(m.createdAt)}
            </p>
            <p className="whitespace-pre-wrap break-words">{m.body}</p>
            <div className="flex gap-2">
              <form action={deleteMessageAction}>
                <input type="hidden" name="id" value={m.id} />
                <button className={btn}>Borrar mensaje</button>
              </form>
              {!m.bannedAt && (
                <form action={banAction}>
                  <input type="hidden" name="userId" value={m.userId} />
                  <input type="hidden" name="banned" value="1" />
                  <button className={btnDanger}>Banear autor</button>
                </form>
              )}
            </div>
          </li>
        ))}
        {list.length === 0 && <li className="text-sm text-[var(--color-muted-foreground)]">Sin mensajes.</li>}
      </ul>
    </Card>
  );
}
