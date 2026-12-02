import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { getPoolForMember } from "@/lib/v2/pools";
import { currentRound, seasonRounds } from "@/lib/v2/predictions";

/** Enlace fijo "Pronosticar": lleva a la jornada en curso de la quiniela. */
export default async function CurrentRoundRedirect({ params }: { params: Promise<{ poolId: string }> }) {
  const me = await requireUser();
  const data = await getPoolForMember(me.id, Number((await params).poolId));
  if (!data) notFound();
  const round = currentRound(await seasonRounds(data.season.id));
  if (!round) redirect(`/quinielas/${data.pool.id}`);
  redirect(`/quinielas/${data.pool.id}/jornada/${round.slug}`);
}
