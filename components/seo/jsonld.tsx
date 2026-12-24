import { BRAND } from "@/lib/brand";

/** JSON-LD global del sitio (Organization + WebApplication). Validar en https://search.google.com/test/rich-results */

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? BRAND.url;

function Script({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function OrganizationLD() {
  return (
    <Script
      data={{
        "@context": "https://schema.org",
        "@type": "Organization",
        name: BRAND.name,
        url: SITE_URL,
        logo: `${SITE_URL}/icon.png`,
        description: BRAND.tagline,
      }}
    />
  );
}

export function WebApplicationLD() {
  return (
    <Script
      data={{
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: BRAND.name,
        url: SITE_URL,
        applicationCategory: "GameApplication",
        operatingSystem: "Web, iOS, Android",
        inLanguage: "es-MX",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        description: BRAND.tagline,
      }}
    />
  );
}
