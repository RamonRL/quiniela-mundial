import { ImageResponse } from "next/og";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/guards";
import { BRAND } from "@/lib/brand";
import { OG_COLORS, ogFonts, readPublic } from "@/lib/og-assets";
import { roundSummary } from "@/lib/v2/player";
import { getPoolForMember, poolRanking } from "@/lib/v2/pools";

export const runtime = "nodejs";

/**
 * Imagen "mi jornada" (1080×1350, formato historia/WhatsApp) solo para el
 * usuario autenticado: no hay URL pública con datos de nadie.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ poolId: string }> }) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const data = await getPoolForMember(me.id, Number((await params).poolId));
  const round = req.nextUrl.searchParams.get("round") ?? "";
  if (!data || !/^[a-z0-9-]{1,40}$/.test(round)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const [sum, ranking, fonts, logo, mascot] = await Promise.all([
    roundSummary(data.pool.id, me.id, data.season.id, round),
    poolRanking(data.pool.id),
    ogFonts(),
    readPublic("hlogo.png"),
    readPublic("mascota.png"),
  ]);
  if (!sum) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const mine = ranking.find((r) => r.userId === me.id);
  const big = { fontFamily: "BigShoulders", fontWeight: 900, lineHeight: 1, textTransform: "uppercase" as const };

  return new ImageResponse(
    (
      <div style={{ height: "100%", width: "100%", display: "flex", flexDirection: "column", alignItems: "center", background: OG_COLORS.bg, color: OG_COLORS.foreground, fontFamily: "DMSans", padding: "70px 60px" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/png;base64,${logo.toString("base64")}`} width={420} height={112} alt="" />
        <div style={{ marginTop: 50, fontSize: 34, letterSpacing: 8, color: OG_COLORS.muted, textTransform: "uppercase" }}>{`${data.competition.name} · ${sum.roundName}`}</div>
        <div style={{ ...big, marginTop: 10, fontSize: 70 }}>{me.nickname ?? "Yo"}</div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 18, marginTop: 30 }}>
          <div style={{ ...big, fontSize: 280, color: OG_COLORS.accent }}>{`+${sum.points}`}</div>
          <div style={{ ...big, fontSize: 60, marginBottom: 40 }}>pts</div>
        </div>
        <div style={{ display: "flex", gap: 40, fontSize: 40, color: OG_COLORS.mutedStrong }}>
          <span>{`${sum.exact} exacto${sum.exact === 1 ? "" : "s"}`}</span>
          {mine?.rank ? <span>{`${mine.rank}.º de ${ranking.length} en ${data.pool.name}`}</span> : null}
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "flex-end" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/png;base64,${mascot.toString("base64")}`} width={300} height={450} alt="" />
        </div>
        <div style={{ fontSize: 34, color: OG_COLORS.accent }}>{`¿Me ganas? Únete gratis en ${BRAND.domain}`}</div>
      </div>
    ),
    { width: 1080, height: 1350, fonts, headers: { "cache-control": "private, no-store" } },
  );
}
