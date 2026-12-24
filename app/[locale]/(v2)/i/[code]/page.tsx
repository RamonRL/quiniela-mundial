import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { findPoolByCode } from "@/lib/v2/pools";
import { JoinFlow } from "../../quinielas/unirme/join-flow";

export const metadata = { title: "Únete a la quiniela", robots: { index: false } };

/**
 * Enlace de invitación. Sin sesión, el middleware manda al login con `next`.
 * No se une con un GET (evita altas forzadas desde otra web): pide confirmar.
 */
export default async function InvitePage({ params }: { params: Promise<{ code: string }> }) {
  const me = await requireUser();
  const code = decodeURIComponent((await params).code);
  const pool = await findPoolByCode(code, me.id);
  if (pool?.isMember) redirect(`/quinielas/${pool.id}`);
  return <JoinFlow invite={{ code, pool }} />;
}
