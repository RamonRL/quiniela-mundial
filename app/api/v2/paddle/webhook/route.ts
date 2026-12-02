import { EventName } from "@paddle/paddle-node-sdk";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { paymentEvents } from "@/lib/db/schema-v2";
import { getPaddleClient, paddleWebhookSecret } from "@/lib/paddle";
import { applyPaddleTxn, type PaddleTxn } from "@/lib/v2/entitlements";

/**
 * Webhook de Paddle para QuiniFut v2 (respaldo de la confirmación en cliente).
 * Firma verificada con el SDK; cada evento se registra una vez en
 * app.payment_events y el entitlement es idempotente.
 */
export async function POST(req: NextRequest) {
  const paddle = getPaddleClient();
  const secret = paddleWebhookSecret();
  const signature = req.headers.get("paddle-signature");
  if (!paddle || !secret) return new NextResponse("Not configured", { status: 503 });
  if (!signature) return new NextResponse("Missing signature", { status: 400 });

  const raw = await req.text();
  let event;
  try {
    event = await paddle.webhooks.unmarshal(raw, secret, signature);
  } catch {
    return new NextResponse("Invalid signature", { status: 401 });
  }

  const inserted = await db
    .insert(paymentEvents)
    .values({ provider: "paddle", eventId: event.eventId, payload: JSON.parse(raw) })
    .onConflictDoNothing()
    .returning({ id: paymentEvents.eventId });
  if (!inserted.length) return NextResponse.json({ ok: true, duplicate: true });

  if (event.eventType === EventName.TransactionCompleted || event.eventType === EventName.TransactionPaid) {
    const applied = await applyPaddleTxn(event.data as unknown as PaddleTxn);
    return NextResponse.json({ ok: true, applied });
  }
  return NextResponse.json({ ok: true, ignored: event.eventType });
}
