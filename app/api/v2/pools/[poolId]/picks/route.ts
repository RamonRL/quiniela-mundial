import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/guards";
import { rateLimit } from "@/lib/ratelimit";
import { getPoolForMember } from "@/lib/v2/pools";
import { savePicks } from "@/lib/v2/predictions";
import type { PickInput } from "@/lib/v2/rules";

/**
 * PUT /api/v2/pools/:id/picks — guarda pronósticos en bloque (JSON
 * `{ picks: [{ matchId, home, away } | { matchId, outcome }] }`). Mismo
 * camino que la server action; lo usan la app nativa y la prueba de carga.
 * Idempotente: el cliente puede reintentar.
 */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ poolId: string }> }) {
  const me = await getCurrentUser();
  if (!me || me.bannedAt) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!(await rateLimit(`v2:picks:${me.id}`, 60, 60_000)).ok) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  const pool = await getPoolForMember(me.id, Number((await params).poolId));
  if (!pool) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const body = (await req.json().catch(() => null)) as { picks?: PickInput[] } | null;
  if (!body || !Array.isArray(body.picks)) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const result = await savePicks(pool.pool, me.id, body.picks.slice(0, 50));
  return NextResponse.json(result);
}
