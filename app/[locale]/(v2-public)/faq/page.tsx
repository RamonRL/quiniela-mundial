import { BRAND } from "@/lib/brand";
import { FAQ } from "@/lib/v2/legal-content";

export const revalidate = 86400;
export const metadata = {
  title: "Preguntas frecuentes",
  description: `Dudas sobre ${BRAND.name}: no es apuestas, no hay premios, precios, puntuación y cierres.`,
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <article className="mx-auto grid max-w-2xl gap-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <h1 className="text-balance font-display text-5xl sm:text-6xl">Preguntas frecuentes</h1>
      {FAQ.map((f) => (
        <section key={f.q} className="grid gap-1">
          <h2 className="text-balance font-display text-2xl">{f.q}</h2>
          <p className="leading-relaxed text-[var(--color-foreground)]/85">{f.a}</p>
        </section>
      ))}
    </article>
  );
}
