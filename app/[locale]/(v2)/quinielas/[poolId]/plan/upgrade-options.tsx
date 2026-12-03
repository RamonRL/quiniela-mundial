"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { initializePaddle, type Paddle } from "@paddle/paddle-js";
import { toast } from "sonner";
import { Check } from "lucide-react";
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

  if (!options.length) return <p className="rounded-xl border border-dashed border-[var(--color-border)] p-4 text-sm">Ya tienes el plan más alto. Para más participantes, contáctanos.</p>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {options.map((o, i) => {
        const featured = o.tier === "team-50";
        return (
          <li
            key={o.tier}
            style={{ animationDelay: `${i * 60}ms` }}
            className={cn(
              "rise-in relative flex flex-col gap-4 overflow-hidden rounded-2xl border bg-[var(--color-surface)] p-5",
              featured ? "border-[var(--color-arena)] shadow-[var(--shadow-arena)]" : "border-[var(--color-border)]",
            )}
          >
            {featured && <div aria-hidden className="halftone pointer-events-none absolute inset-0 opacity-[0.06]" />}
            {featured && (
              <span className="absolute right-3 top-3 rounded-full bg-[var(--color-arena)] px-2 py-0.5 font-mono text-[0.55rem] uppercase tracking-[0.2em] text-white">Más elegido</span>
            )}
            <div className="relative">
              <p className="font-mono text-[0.6rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)]">{o.name}</p>
              <p className="font-display text-5xl leading-none tabular">
                {o.members}
                <span className="ml-1 text-base text-[var(--color-muted-foreground)]">personas</span>
              </p>
            </div>
            <ul className="relative grid flex-1 content-start gap-1.5 text-sm">
              {o.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-[var(--color-arena)]" />
                  {f}
                </li>
              ))}
            </ul>
            <div className="relative grid gap-2">
              <p className={cn("font-display text-3xl tabular", featured && "text-[var(--color-arena)] glow-arena")}>{(o.priceId && prices[o.priceId]) || "…"}</p>
              <Button onClick={() => buy(o.tier)} disabled={pending || !paddle || !o.priceId} variant={featured ? "default" : "outline"} size="lg">
                Elegir {o.name}
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
