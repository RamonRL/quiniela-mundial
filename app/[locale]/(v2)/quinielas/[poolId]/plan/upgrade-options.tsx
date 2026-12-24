"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { initializePaddle, type Paddle } from "@paddle/paddle-js";
import { toast } from "sonner";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Tier } from "@/lib/v2/rules";
import { confirmUpgradeAction, startUpgradeAction } from "./actions";

type Option = { tier: Tier; name: string; members: number; features: string[]; priceId: string | null };

export function UpgradeOptions({
  poolId,
  options,
  clientToken,
  environment,
}: {
  poolId: number;
  options: Option[];
  clientToken: string | null;
  environment: "sandbox" | "production";
}) {
  const router = useRouter();
  const [paddle, setPaddle] = useState<Paddle>();
  const [prices, setPrices] = useState<Record<string, string>>({});
  // Sin precio que esperar (sin pagos configurados), no se queda "cargando".
  const [ready, setReady] = useState(!clientToken || !options.some((o) => o.priceId));
  const [chosen, setChosen] = useState<Tier>("team-50");
  const [pending, start] = useTransition();
  const txnRef = useRef<string | null>(null);

  useEffect(() => {
    if (!clientToken) return;
    initializePaddle({
      environment,
      token: clientToken,
      eventCallback: (e) => {
        if (e.name === "checkout.completed" && txnRef.current) {
          const txnId = txnRef.current;
          txnRef.current = null;
          void confirmUpgradeAction(poolId, txnId).then((r) => {
            if (r.ok) toast.success("¡Quiniela ampliada!");
            else toast.info("Pago recibido. El plan se activará en unos segundos.");
            router.push(`/quinielas/${poolId}`);
          });
        }
      },
    }).then((p) => {
      if (!p) return setReady(true);
      setPaddle(p);
      // Precio en la moneda local del visitante (MXN en México, USD en el resto).
      const items = options.flatMap((o) => (o.priceId ? [{ priceId: o.priceId, quantity: 1 }] : []));
      if (items.length)
        void p
          .PricePreview({ items })
          .then((r) => setPrices(Object.fromEntries(r.data.details.lineItems.map((l) => [l.price.id, l.formattedTotals.total]))))
          .catch(() => {})
          .finally(() => setReady(true));
    });
  }, [clientToken, environment, options, poolId, router]);

  function buy(tier: Tier) {
    start(async () => {
      const r = await startUpgradeAction(poolId, tier);
      if (!r.txnId || !paddle) return void toast.error(r.error ?? "Los pagos no están disponibles ahora mismo.");
      txnRef.current = r.txnId;
      paddle.Checkout.open({ transactionId: r.txnId, settings: { displayMode: "overlay", locale: "es" } });
    });
  }

  const o = options.find((x) => x.tier === chosen) ?? options[0];
  if (!o) return <p className="rounded-2xl bg-[var(--color-surface)] p-5">Ya tienes el pase más grande.</p>;
  const price = o.priceId && prices[o.priceId];
  return (
    <div className="grid gap-3">
      <div role="radiogroup" aria-label="Participantes" className="grid auto-cols-fr grid-flow-col gap-2">
        {options.map((x) => (
          <button
            key={x.tier}
            type="button"
            role="radio"
            aria-checked={x.tier === o.tier}
            onClick={() => setChosen(x.tier)}
            className={cn(
              "press grid min-h-24 content-center justify-items-center rounded-2xl sm:min-h-32",
              x.tier === o.tier ? "bg-[var(--color-foreground)] text-[var(--color-bg)]" : "bg-[var(--color-surface)] hover:bg-[var(--color-surface-2)]",
            )}
          >
            <span className="font-display text-4xl tabular sm:text-6xl">{x.members}</span>
            <span className="text-xs sm:text-sm">personas</span>
          </button>
        ))}
      </div>
      <div className="grid gap-6 rounded-3xl bg-[var(--color-surface)] p-6 sm:grid-cols-[1fr_auto] sm:items-end sm:p-8">
        <div className="grid gap-4">
          <h2 className="font-display text-3xl">{o.name}</h2>
          <ul className="grid gap-2.5">
            {[`Hasta ${o.members} participantes`, ...o.features].map((f, i) => (
              <li key={f} className="stagger flex items-start gap-3" style={{ "--i": i } as React.CSSProperties}>
                <Check className="mt-0.5 size-5 shrink-0 text-[var(--color-success)]" strokeWidth={3} /> {f}
              </li>
            ))}
          </ul>
        </div>
        <div className="grid gap-3 sm:w-64 sm:justify-items-end sm:text-right">
          <div className="min-h-16">
            {price ? <p key={o.tier} className="pop font-display text-5xl tabular">{price}</p> : ready ? null : <span className="skeleton block h-12 w-36 rounded-xl" />}
            {price && <p className="text-sm text-[var(--color-muted-foreground)]">Pago único por este torneo</p>}
          </div>
          <Button onClick={() => buy(o.tier)} disabled={pending || !paddle || !o.priceId} size="lg" className="w-full">
            {pending && <Loader2 className="animate-spin" />} Elegir {o.name}
          </Button>
          {ready && !price && <p className="text-sm text-[var(--color-muted-foreground)]">Los pagos no están disponibles ahora mismo.</p>}
        </div>
      </div>
    </div>
  );
}
