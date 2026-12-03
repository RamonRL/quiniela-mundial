import Link from "next/link";
import { competitionsAdmin } from "@/lib/v2/ops";
import { toggleCompetitionAction } from "../actions";
import { Card, btn, btnPrimary } from "../ui";

export const dynamic = "force-dynamic";

export default async function CompetitionsAdmin() {
  const list = await competitionsAdmin();
  return (
    <Card title="Competiciones">
      <p className="text-xs text-[var(--color-muted-foreground)]">
        Habilita una liga solo tras verificar la cobertura en directo de su temporada (<code>scripts/v2/check-coverage.ts</code>). El calendario se recarga cada día a las 10:00 UTC.
      </p>
      <ul className="grid gap-2">
        {list.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] p-3 text-sm">
            <span>
              <b>{c.name}</b>{" "}
              <span className={c.enabled ? "text-[var(--color-pitch)]" : "text-[var(--color-muted-foreground)]"}>{c.enabled ? "habilitada" : "deshabilitada"}</span>
              <span className="block text-xs text-[var(--color-muted-foreground)]">
                {c.seasons} temporadas · {c.matches} partidos · {c.pools} quinielas ·{" "}
                <Link className="underline" href={`/${c.slug}/calendario`}>
                  calendario
                </Link>
              </span>
            </span>
            <form action={toggleCompetitionAction}>
              <input type="hidden" name="id" value={c.id} />
              <input type="hidden" name="enabled" value={c.enabled ? "0" : "1"} />
              <button className={c.enabled ? btn : btnPrimary}>{c.enabled ? "Deshabilitar" : "Habilitar"}</button>
            </form>
          </li>
        ))}
      </ul>
    </Card>
  );
}
