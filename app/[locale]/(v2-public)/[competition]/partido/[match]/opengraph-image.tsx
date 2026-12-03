import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/brand";
import { OG_COLORS, ogFonts, readPublic } from "@/lib/og-assets";
import { getCompetition, publicMatch } from "@/lib/v2/public";

export const runtime = "nodejs";
export const revalidate = 300;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Partido en QuiniFut";

/** Escudo como data URL (PNG del proveedor: Satori no admite WebP). */
async function crest(providerId: number | null) {
  if (!providerId) return null;
  const r = await fetch(`https://media.api-sports.io/football/teams/${providerId}.png`, { next: { revalidate: 86400 } }).catch(() => null);
  return r?.ok ? `data:image/png;base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}` : null;
}

export default async function Image({ params }: { params: Promise<{ competition: string; match: string }> }) {
  const { competition, match } = await params;
  const comp = await getCompetition(competition);
  const id = Number(/^(\d+)/.exec(match)?.[1]);
  const m = comp && id ? await publicMatch(comp.id, id) : null;
  const [fonts, logo, hc, ac] = await Promise.all([ogFonts(), readPublic("hlogo.png"), crest(m?.homeProviderId ?? null), crest(m?.awayProviderId ?? null)]);
  const played = m && (m.status === "finished" || m.status === "live");
  const when = m
    ? new Intl.DateTimeFormat("es-MX", { timeZone: comp!.defaultTz, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(m.kickoffAt)
    : "";
  const Side = ({ name, src }: { name: string; src: string | null }) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, width: 360 }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} width={190} height={190} alt="" />
      ) : (
        <div style={{ width: 190, height: 190, borderRadius: 999, background: OG_COLORS.surface2 }} />
      )}
      <div style={{ fontFamily: "BigShoulders", fontWeight: 900, fontSize: 52, textTransform: "uppercase", textAlign: "center", lineHeight: 1 }}>{name}</div>
    </div>
  );
  return new ImageResponse(
    (
      <div style={{ height: "100%", width: "100%", display: "flex", flexDirection: "column", background: OG_COLORS.bg, color: OG_COLORS.foreground, fontFamily: "DMSans", padding: "44px 60px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/png;base64,${logo.toString("base64")}`} width={300} height={80} alt="" />
          <div style={{ fontSize: 26, color: OG_COLORS.muted, letterSpacing: 4, textTransform: "uppercase" }}>{m ? `${comp!.name} · ${m.roundName}` : BRAND.name}</div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between" }}>
          <Side name={m?.home ?? "Por definir"} src={hc} />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <div style={{ fontFamily: "BigShoulders", fontWeight: 900, fontSize: played ? 150 : 90, color: OG_COLORS.accent, lineHeight: 1 }}>
              {played ? `${m!.homeScore}-${m!.awayScore}` : "VS"}
            </div>
            <div style={{ fontSize: 24, color: OG_COLORS.muted, textTransform: "uppercase", letterSpacing: 3 }}>{m?.status === "finished" ? "Final" : m?.status === "live" ? "En vivo" : ""}</div>
          </div>
          <Side name={m?.away ?? "Por definir"} src={ac} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: OG_COLORS.mutedStrong }}>
          <span>{played ? "¿Lo acertaste?" : when}</span>
          <span style={{ color: OG_COLORS.accent }}>{`Pronostica gratis en ${BRAND.domain}`}</span>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
