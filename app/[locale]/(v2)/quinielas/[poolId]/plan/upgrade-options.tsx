"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { initializePaddle, type Paddle } from "@paddle/paddle-js";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Tier } from "@/lib/v2/rules";
import { confirmUpgradeAction, startUpgradeAction } from "./actions";

type Option = { tier: Tier; members: number; extra: string; priceId: string | null };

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
      if (!p) return;
      setPaddle(p);
      // Precio en la moneda local del visitante (MXN en México, USD en el resto).
      const items = options.flatMap((o) => (o.priceId ? [{ priceId: o.priceId, quantity: 1 }] : []));
      if (items.length)
        void p.PricePreview({ items }).then((r) =>
          setPrices(Object.fromEntries(r.data.details.lineItems.map((l) => [l.price.id, l.formattedTotals.total]))),
        );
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

  if (!options.length) return <p className="text-sm">Ya tienes el plan más alto. Para más participantes, contáctanos.</p>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {options.map((o) => (
        <li key={o.tier} className="grid gap-2 rounded-xl border border-[var(--color-border)] p-4">
          <p className="font-display text-lg font-bold">Hasta {o.members} participantes</p>
          <p className="text-sm text-[var(--color-muted-foreground)]">{o.extra}</p>
          <p className="font-mono text-xl font-black">{(o.priceId && prices[o.priceId]) || "…"}</p>
          <Button onClick={() => buy(o.tier)} disabled={pending || !paddle || !o.priceId}>Ampliar</Button>
        </li>
      ))}
    </ul>
  );
}
