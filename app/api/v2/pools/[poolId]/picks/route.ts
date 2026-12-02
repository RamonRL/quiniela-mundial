import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { savePicks } from "@/lib/v2/predictions";
import type { PickInput } from "@/lib/v2/rules";

/**
 * PUT /api/v2/pools/:id/picks — guarda pronósticos en bloque (JSON
 * `{ picks: [{ matchId, home, away } | { matchId, outcome }] }`). Camino
 * caliente del cierre de jornada: identidad desde el JWT verificado en local
 * (getClaims) y UNA sola consulta a la BD (membresía, baneo y cierre se
 * comprueban dentro del INSERT). Lo usan la app nativa y la prueba de carga.
 */

// ponytail: límite por usuario en memoria de la instancia (aproximado: cada
// instancia lleva su cuenta). Evita una escritura a la BD por guardado; si hace
// falta un límite global, ponerlo en el WAF de Vercel.
const WINDOW_MS = 60_000;
const LIMIT = 60;
const hits = new Map<string, { start: number; n: number }>();
function allow(userId: string): boolean {
  const now = Date.now();
  const h = hits.get(userId);
  if (!h || now - h.start > WINDOW_MS) {
    if (hits.size > 50_000) hits.clear();
    hits.set(userId, { start: now, n: 1 });
    return true;
  }
  return ++h.n <= LIMIT;
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ poolId: string }> }) {
  const supabase = await createSupabaseServerClient();
  const userId = await supabase.auth
    .getClaims()
    .then((r) => r.data?.claims?.sub ?? null)
    .catch(() => null);
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!allow(userId)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  const poolId = Number((await params).poolId);
  const body = (await req.json().catch(() => null)) as { picks?: PickInput[] } | null;
  if (!Number.isInteger(poolId) || !body || !Array.isArray(body.picks)) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  return NextResponse.json(await savePicks(poolId, userId, body.picks.slice(0, 50)));
}
