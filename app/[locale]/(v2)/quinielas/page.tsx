import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { myPools, openSeasons } from "@/lib/v2/pools";
import { CreateForm, JoinForm } from "./forms";

export const metadata = { title: "Mis quinielas · QuiniFut", robots: { index: false } };

export default async function QuinielasPage() {
  const me = await requireUser();
  const [pools, seasons] = await Promise.all([myPools(me.id), openSeasons()]);

  return (
    <div className="grid gap-6">
      <section className="grid gap-3">
        <h1 className="text-2xl font-black">Mis quinielas</h1>
        {pools.length === 0 ? (
          <p className="text-sm text-[var(--color-muted-foreground)]">Aún no estás en ninguna. Crea una o únete con un código.</p>
        ) : (
          <ul className="grid gap-2">
            {pools.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/quinielas/${p.id}`}
                  className="flex items-center justify-between rounded-lg border border-[var(--color-border)] px-4 py-3 hover:border-[var(--color-arena)]/50"
                >
                  <span className="grid">
                    <span className="font-semibold">{p.name}</span>
                    <span className="text-xs text-[var(--color-muted-foreground)]">
                      {p.competitionName} · {p.seasonName} · {p.mode === "marcador" ? "Marcador" : "Solo ganador"} · {p.members} miembros
                    </span>
                  </span>
                  <span className="text-right text-sm">
                    {p.myRank ? <><b>{p.myRank}º</b> · {p.myPoints} pts</> : <span className="text-[var(--color-muted-foreground)]">—</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Card>
        <CardHeader><CardTitle>Unirme con un código</CardTitle></CardHeader>
        <CardContent><JoinForm /></CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Crear una quiniela</CardTitle></CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-[var(--color-muted-foreground)]">Gratis hasta 10 participantes. Sin apuestas: se compite por puntos y por el primer lugar del ranking.</p>
          <CreateForm seasons={seasons} />
        </CardContent>
      </Card>
    </div>
  );
}
