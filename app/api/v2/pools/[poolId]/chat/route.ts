import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/guards";
import { deleteMessage, listMessages, postMessage } from "@/lib/v2/chat";

// ponytail: límite por usuario en memoria de la instancia (aproximado).
const recent = new Map<string, number[]>();
function allow(userId: string) {
  const now = Date.now();
  const list = (recent.get(userId) ?? []).filter((t) => now - t < 10_000);
  if (list.length >= 8) return false;
  list.push(now);
  if (recent.size > 20_000) recent.clear();
  recent.set(userId, list);
  return true;
}

type Ctx = { params: Promise<{ poolId: string }> };

/** GET ?after=<id>: mensajes nuevos (polling del cliente mientras el chat está abierto). */
export async function GET(req: NextRequest, { params }: Ctx) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const after = Number(req.nextUrl.searchParams.get("after") ?? 0) || 0;
  const rows = await listMessages(Number((await params).poolId), me.id, after);
  if (!rows) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ messages: rows, me: me.id }, { headers: { "cache-control": "private, no-store" } });
}

export async function POST(req: NextRequest, { params }: Ctx) {
  const me = await getCurrentUser();
  if (!me || me.bannedAt) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!allow(me.id)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const body = (await req.json().catch(() => null)) as { text?: string } | null;
  const ok = await postMessage(Number((await params).poolId), me.id, String(body?.text ?? ""));
  return NextResponse.json({ ok }, { status: ok ? 200 : 400 });
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = Number(req.nextUrl.searchParams.get("id"));
  const ok = Number.isInteger(id) && (await deleteMessage(Number((await params).poolId), me.id, id));
  return NextResponse.json({ ok }, { status: ok ? 200 : 404 });
}
