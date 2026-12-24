import { redirect } from "next/navigation";
import { loadRound } from "../load";
import { StepTour } from "./step-tour";

export const metadata = { title: "Paso a paso", robots: { index: false } };

export default async function StepPage({ params }: { params: Promise<{ poolId: string; round: string }> }) {
  const { me, pool, round, rows, matches, openIds, tz } = await loadRound(params);
  const open = rows.filter((r) => openIds.includes(r.id));
  const back = `/quinielas/${pool.id}/jornada/${round}`;
  if (!open.length) redirect(back);
  return <StepTour userId={me.id} poolId={pool.id} mode={pool.mode} tz={tz} rows={open} roundName={matches[0].roundName} back={back} />;
}
