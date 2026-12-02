import type { Metadata } from "next";
import { LEGAL_LAST_UPDATED } from "@/lib/legal";
import { LEGAL_REVIEWED, type LegalDoc } from "@/lib/v2/legal-content";

export function legalMetadata(doc: LegalDoc): Metadata {
  return { title: doc.title, description: doc.description, alternates: { canonical: `/${doc.slug}` } };
}

export function DraftBanner() {
  if (LEGAL_REVIEWED || process.env.VERCEL_ENV === "production") return null;
  return (
    <p className="rounded-md border border-[var(--color-accent)] bg-[color-mix(in_oklch,var(--color-accent)_12%,transparent)] px-3 py-2 text-xs">
      Borrador pendiente de revisión legal (visible solo fuera de producción).
    </p>
  );
}

export function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <article className="grid max-w-2xl gap-6">
      <DraftBanner />
      <header className="grid gap-1">
        <h1 className="text-3xl font-black">{doc.title}</h1>
        <p className="text-sm text-[var(--color-muted-foreground)]">Última actualización: {LEGAL_LAST_UPDATED}</p>
      </header>
      {doc.sections.map((s) => (
        <section key={s.title} className="grid gap-2">
          <h2 className="font-display text-lg font-bold">{s.title}</h2>
          {s.body.map((p) => (
            <p key={p.slice(0, 40)} className="text-[0.95rem] leading-relaxed">{p}</p>
          ))}
        </section>
      ))}
    </article>
  );
}
