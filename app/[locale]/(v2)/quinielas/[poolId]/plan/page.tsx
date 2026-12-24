import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shell/page-header";
import { LEGAL_OWNER } from "@/lib/legal";
import { requireUser } from "@/lib/auth/guards";
import { getPoolForMember } from "@/lib/v2/pools";
import { TIER_MEMBER_LIMIT, type Tier } from "@/lib/v2/rules";
import { paddlePriceForTier } from "@/lib/v2/entitlements";
import { paddleClientToken, paddlePublicEnv } from "@/lib/paddle";
import { UpgradeOptions } from "./upgrade-options";

export const metadata = { title: "Ampliar quiniela", robots: { index: false } };

/** `features`: lo que añade cada pase; los de arriba incluyen lo de los anteriores. */
const PLANS: { tier: Tier; name: string; features: string[] }[] = [
  { tier: "team-20", name: "Pase 20", features: ["Sin anuncios para nadie del grupo"] },
  { tier: "team-50", name: "Pase 50", features: ["Departamentos con su propio ranking", "Un anuncio fijado para todos", "Descargar el ranking (CSV)"] },
  { tier: "team-100", name: "Pase 100", features: ["El logo de tu empresa en la app"] },
  { tier: "team-250", name: "Pase 250", features: [] },
];

export default async function PlanPage({ params }: { params: Promise<{ poolId: string }> }) {
  const me = await requireUser();
  const data = await getPoolForMember(me.id, Number((await params).poolId));
  if (!data) notFound();
  const { pool, tier, memberLimit, role } = data;
  const canManage = role === "owner" || role === "admin";
  const options = PLANS.filter((p) => memberLimit == null || TIER_MEMBER_LIMIT[p.tier]! > memberLimit).map((p) => ({
    ...p,
    features: PLANS.slice(0, PLANS.indexOf(p) + 1).flatMap((x) => x.features),
    members: TIER_MEMBER_LIMIT[p.tier]!,
    priceId: paddlePriceForTier(p.tier),
  }));

  const current = tier === "free" ? "Gratis" : (PLANS.find((p) => p.tier === tier)?.name ?? tier);
  return (
    <div className="grid grid-cols-1 gap-8">
      <PageHeader title="¿Cuántos serán?" description={`Ahora caben ${memberLimit ?? "todos los que quieran"} (${current}). Se paga una vez por torneo, sin suscripción.`} />
      {!canManage ? (
        <p className="rounded-2xl bg-[var(--color-surface)] p-5">Solo quien administra la quiniela puede ampliarla. Pásale el dato.</p>
      ) : (
        <UpgradeOptions poolId={pool.id} options={options} clientToken={paddleClientToken()} environment={paddlePublicEnv()} />
      )}
      <p className="max-w-2xl text-pretty text-sm text-[var(--color-muted-foreground)]">
        Pagas por funciones del software: más participantes y herramientas para grupos. QuiniFut no gestiona apuestas, dinero entre usuarios ni premios. ¿Son más de 250?{" "}
        <a className="font-semibold text-[var(--color-foreground)] underline" href={`mailto:${LEGAL_OWNER.email}?subject=Quiniela%20de%20m%C3%A1s%20de%20250%20personas`}>Escríbenos</a>.
      </p>
    </div>
  );
}
