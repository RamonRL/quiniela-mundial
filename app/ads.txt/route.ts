/**
 * ads.txt de AdSense: autoriza a Google a vender el inventario de quinifut.com.
 * Sin NEXT_PUBLIC_ADSENSE_CLIENT (ca-pub-…) responde 404.
 */
export const dynamic = "force-static";

export function GET() {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  if (!client) return new Response("Not found", { status: 404 });
  const pub = client.replace(/^ca-/, "");
  return new Response(`google.com, ${pub}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=86400" },
  });
}
