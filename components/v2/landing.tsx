import Link from "next/link";
import { CalendarDays, ListOrdered, Radio, Target, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";
import { FAQ } from "@/lib/v2/legal-content";

/**
 * Landing de QuiniFut (home y landings de campaña). Requisitos de
 * docs/v2/PUBLICIDAD.md: "sin apuestas" arriba del todo, mención de
 * compras opcionales y ninguna referencia a dinero (sin premios).
 */
export function Landing({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  const steps = [
    { icon: Users, title: "Crea tu quiniela", text: "Elige la liga y el modo de juego. Gratis hasta 10 participantes." },
    { icon: Target, title: "Invita y pronostica", text: "Comparte el código o el QR. Cada quien pronostica la jornada antes del cierre." },
    { icon: Radio, title: "Sigue el ranking en vivo", text: "Marcadores en directo y puntos que se actualizan solos durante cada partido." },
  ];
  return (
    <div className="grid gap-16">
      <section className="grid gap-5 pt-6 text-center">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.3em] text-[var(--color-arena)]">{eyebrow}</p>
        <h1 className="mx-auto max-w-3xl font-display text-4xl font-black leading-tight sm:text-6xl">{title}</h1>
        <p className="mx-auto max-w-2xl text-lg text-[var(--color-muted-foreground)]">{subtitle}</p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg"><Link href="/quinielas">Crear mi quiniela gratis</Link></Button>
          <Button asChild size="lg" variant="outline"><Link href="/quinielas">Tengo un código</Link></Button>
        </div>
        <p className="text-xs text-[var(--color-muted-foreground)]">Sin apuestas, sin dinero y sin premios: se compite por puntos. Compras opcionales para grupos grandes.</p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {steps.map((s) => (
          <div key={s.title} className="grid gap-2 rounded-xl border border-[var(--color-border)] p-5">
            <s.icon className="size-6 text-[var(--color-arena)]" />
            <h2 className="font-display text-lg font-bold">{s.title}</h2>
            <p className="text-sm text-[var(--color-muted-foreground)]">{s.text}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2 rounded-xl border border-[var(--color-border)] p-5">
          <h2 className="font-display text-xl font-bold">Dos formas de jugar</h2>
          <p className="text-sm"><b>Marcador:</b> pronostica el resultado exacto. 5 puntos si lo clavas; 3, 2 o 1 si te acercas.</p>
          <p className="text-sm"><b>Solo ganador:</b> local, empate o visitante. La más rápida para grupos grandes.</p>
        </div>
        <div className="grid gap-2 rounded-xl border border-[var(--color-border)] p-5">
          <h2 className="font-display text-xl font-bold">Quiniela para la oficina</h2>
          <p className="text-sm text-[var(--color-muted-foreground)]">
            Hasta 250 participantes, ranking por departamentos, anuncio fijado y el logo de tu empresa. Pago por factura para empresas.
          </p>
        </div>
      </section>

      <section className="grid gap-3 text-center">
        <h2 className="font-display text-2xl font-bold">Liga MX, en directo</h2>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild variant="outline"><Link href="/liga-mx/calendario"><CalendarDays /> Calendario</Link></Button>
          <Button asChild variant="outline"><Link href="/liga-mx/tabla"><ListOrdered /> Tabla general</Link></Button>
        </div>
      </section>

      <section className="grid gap-4">
        <h2 className="font-display text-2xl font-bold">Preguntas frecuentes</h2>
        {FAQ.slice(0, 4).map((f) => (
          <div key={f.q} className="grid gap-1">
            <h3 className="font-semibold">{f.q}</h3>
            <p className="text-sm text-[var(--color-muted-foreground)]">{f.a}</p>
          </div>
        ))}
        <Link href="/faq" className="text-sm underline">Ver todas las preguntas</Link>
      </section>

      <p className="text-center text-xs text-[var(--color-muted-foreground)]">{BRAND.tagline}.</p>
    </div>
  );
}
