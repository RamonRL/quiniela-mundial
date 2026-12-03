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

const PLANS: { tier: Tier; name: string; features: string[] }[] = [
  { tier: "team-20", name: "Pase 20", features: ["Sin anuncios para todos"] },
  { tier: "team-50", name: "Pase 50", features: ["Sin anuncios", "Departamentos con su ranking", "Anuncio fijado", "Exportar ranking (CSV)"] },
  { tier: "team-100", name: "Pase 100", features: ["Todo lo del Pase 50", "Logo de tu empresa en la app"] },
  { tier: "team-250", name: "Pase 250", features: ["Todo lo del Pase 100", "Ideal para empresas grandes"] },
];

export default async function PlanPage({ params }: { params: Promise<{ poolId: string }> }) {
  const me = await requireUser();
  const data = await getPoolForMember(me.id, Number((await params).poolId));
  if (!data) notFound();
  const { pool, tier, memberLimit, role } = data;
  const canManage = role === "owner" || role === "admin";
  const options = PLANS.filter((p) => memberLimit == null || TIER_MEMBER_LIMIT[p.tier]! > memberLimit).map((p) => ({
    ...p,
    members: TIER_MEMBER_LIMIT[p.tier]!,
    priceId: paddlePriceForTier(p.tier),
  }));

  const current = tier === "free" ? "Gratis" : (PLANS.find((p) => p.tier === tier)?.name ?? tier);
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={pool.name}
        title="Ampliar"
        description={`Plan actual: ${current} · hasta ${memberLimit ?? "∞"} participantes. Pago único por torneo, sin suscripción.`}
      />
      {!canManage ? (
        <p className="rounded-xl border border-dashed border-[var(--color-border)] p-4 text-sm">Solo quien administra la quiniela puede ampliarla.</p>
      ) : (
        <UpgradeOptions poolId={pool.id} options={options} clientToken={paddleClientToken()} environment={paddlePublicEnv()} />
      )}
      <p className="font-editorial text-xs italic text-[var(--color-muted-foreground)]">
        Pagas por funciones del software (más participantes y herramientas para grupos). QuiniFut no gestiona apuestas, dinero entre usuarios ni premios. Para más de 250
        personas, <a className="underline" href={`mailto:${LEGAL_OWNER.email}?subject=Quiniela%20de%20m%C3%A1s%20de%20250%20personas`}>contáctanos</a>.
      </p>
    </div>
  );
}
