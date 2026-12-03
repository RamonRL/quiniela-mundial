import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";
import { matchPath, sitemapEntries } from "@/lib/v2/public";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = (p: string) => `${BRAND.url}${p}`;
  const staticUrls: MetadataRoute.Sitemap = [
    { url: u("/"), changeFrequency: "weekly", priority: 1 },
    { url: u("/quiniela-liga-mx"), changeFrequency: "weekly", priority: 0.9 },
    { url: u("/faq"), changeFrequency: "monthly", priority: 0.5 },
    ...["/terminos", "/privacidad", "/cookies", "/aviso-legal"].map((p) => ({ url: u(p), changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
  const comps = await sitemapEntries();
  return [
    ...staticUrls,
    ...comps.flatMap((c) => [
      { url: u(`/${c.comp}/calendario`), changeFrequency: "daily" as const, priority: 0.8 },
      { url: u(`/${c.comp}/tabla`), changeFrequency: "daily" as const, priority: 0.8 },
      { url: u(`/${c.comp}/liguilla`), changeFrequency: "daily" as const, priority: 0.7 },
      { url: u(`/${c.comp}/estadisticas`), changeFrequency: "weekly" as const, priority: 0.6 },
      ...c.rounds.map((r) => ({ url: u(`/${c.comp}/jornada/${r}`), changeFrequency: "daily" as const, priority: 0.7 })),
      ...c.matches.map((m) => ({ url: u(matchPath(c.comp, m)), lastModified: m.kickoffAt, changeFrequency: "daily" as const, priority: 0.6 })),
    ]),
  ];
}
