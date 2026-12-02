import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { getPoolForMember } from "@/lib/v2/pools";
import { TIER_MEMBER_LIMIT, type Tier } from "@/lib/v2/rules";
import { paddlePriceForTier } from "@/lib/v2/entitlements";
import { paddleClientToken, paddlePublicEnv } from "@/lib/paddle";
import { UpgradeOptions } from "./upgrade-options";

export const metadata = { title: "Ampliar quiniela · QuiniFut", robots: { index: false } };

const PLANS: { tier: Tier; extra: string }[] = [
  { tier: "team-20", extra: "Sin anuncios para todos" },
  { tier: "team-50", extra: "Departamentos, anuncio fijado y exportar ranking" },
  { tier: "team-100", extra: "Todo lo anterior + logo de tu empresa" },
  { tier: "team-250", extra: "Todo lo anterior, hasta 250 personas" },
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

  return (
    <div className="grid gap-5">
      <div className="grid gap-1">
        <Link href={`/quinielas/${pool.id}`} className="text-xs text-[var(--color-muted-foreground)] hover:underline">← {pool.name}</Link>
        <h1 className="text-2xl font-black">Ampliar la quiniela</h1>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          Plan actual: {tier === "free" ? "Gratis" : tier} · hasta {memberLimit ?? "∞"} participantes. Pago único por torneo.
        </p>
      </div>
      {!canManage ? (
        <p className="text-sm">Solo quien administra la quiniela puede ampliarla.</p>
      ) : (
        <UpgradeOptions
          poolId={pool.id}
          options={options}
          clientToken={paddleClientToken()}
          environment={paddlePublicEnv()}
        />
      )}
      <p className="text-xs text-[var(--color-muted-foreground)]">
        Pagas por funciones del software (más participantes y herramientas para grupos). QuiniFut no gestiona apuestas, dinero entre
        usuarios ni premios. Para más de 250 personas, <Link className="underline" href="/contacto">contáctanos</Link>.
      </p>
    </div>
  );
}
