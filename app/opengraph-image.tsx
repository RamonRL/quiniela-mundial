import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/brand";
import { OG_COLORS, ogFonts, readPublic } from "@/lib/og-assets";

export const runtime = "nodejs";
export const alt = `${BRAND.name} — ${BRAND.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** OG principal de QuiniFut: logo, lema y la declaración "sin apuestas". */
export default async function OpenGraphImage() {
  const [fonts, logo] = await Promise.all([ogFonts(), readPublic("hlogo.png")]);
  const logoUrl = `data:image/png;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: 40,
          background: OG_COLORS.bg,
          color: "#ffffff",
          fontFamily: "DM Sans",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} width={840} height={223} alt="" />
        <div style={{ fontSize: 44, fontFamily: "Big Shoulders Display", fontWeight: 800, letterSpacing: 1 }}>
          Quiniela Liga MX con tus amigos
        </div>
        <div style={{ fontSize: 28, color: "#c9ccd3" }}>{`Gratis y sin apuestas · Ranking en vivo · ${BRAND.domain}`}</div>
      </div>
    ),
    { ...size, fonts },
  );
}
