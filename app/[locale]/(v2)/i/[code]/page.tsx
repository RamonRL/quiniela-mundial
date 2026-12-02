import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { findPoolByCode } from "@/lib/v2/pools";
import { JoinForm } from "../../quinielas/forms";

export const metadata = { title: "Únete a la quiniela · QuiniFut", robots: { index: false } };

/**
 * Enlace de invitación. Sin sesión, el middleware manda al login con `next`.
 * No se une con un GET (evita altas forzadas desde otra web): pide confirmar.
 */
export default async function InvitePage({ params }: { params: Promise<{ code: string }> }) {
  const me = await requireUser();
  const code = decodeURIComponent((await params).code);
  const pool = await findPoolByCode(code, me.id);
  if (pool?.isMember) redirect(`/quinielas/${pool.id}`);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{pool ? `Te invitan a «${pool.name}»` : "Invitación no válida"}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        <p className="text-sm text-[var(--color-muted-foreground)]">
          {pool
            ? `${pool.competitionName} · ${pool.seasonName} · ${pool.mode === "marcador" ? "Marcador" : "Solo ganador"} · ${pool.members} miembros. Gratis y sin apuestas.`
            : "Revisa el código o pide un enlace nuevo."}
        </p>
        <JoinForm defaultCode={pool ? code : ""} />
      </CardContent>
    </Card>
  );
}
