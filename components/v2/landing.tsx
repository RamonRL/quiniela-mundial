import Link from "next/link";
import { Building2, CalendarDays, Check, ChevronDown, ListOrdered, Radio, Share2, Target, Trophy, Users } from "lucide-react";
import { Counter } from "@/components/animation/counter";
import { Reveal } from "@/components/animation/reveal";
import { Crest } from "@/components/v2/crest";
import { Mascot } from "@/components/v2/mascot";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";
import { FAQ } from "@/lib/v2/legal-content";
import { currentSeason, getCompetition, matchPath, seasonSchedule } from "@/lib/v2/public";

/** Próximos partidos reales de la Liga MX (o los últimos jugados) para la portada. */
async function showcase() {
  const comp = await getCompetition("liga-mx");
  const season = comp ? await currentSeason(comp.id) : null;
  if (!comp || !season) return null;
  const all = await seasonSchedule(season.id);
  const upcoming = all.filter((m) => m.status !== "finished").slice(0, 4);
  return { comp, season, matches: upcoming.length ? upcoming : all.slice(-4).reverse(), upcoming: upcoming.length > 0 };
}

const TICKER = ["Gratis hasta 10 participantes", "Sin apuestas", "Ranking en vivo", "Marcador o solo ganador", "Liga MX y Liguilla", "Para amigos y oficinas", "Escudos oficiales", "Chat de tu quiniela"];

/**
 * Landing de QuiniFut (home y landings de campaña). Requisitos de
 * docs/v2/PUBLICIDAD.md: "sin apuestas" arriba del todo, mención de
 * compras opcionales y ninguna referencia a dinero (sin premios).
 */
export async function Landing({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  const show = await showcase();
  const fmt = show && new Intl.DateTimeFormat("es-MX", { timeZone: show.comp.defaultTz, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const feature = show?.matches[0];
  const steps = [
    { icon: Users, title: "Crea tu quiniela", text: "Elige la liga y el modo de juego. Gratis hasta 10 participantes." },
    { icon: Target, title: "Invita y pronostica", text: "Comparte el código, el enlace o el QR. Cada quien pronostica antes del cierre." },
    { icon: Radio, title: "Vive cada jornada", text: "Marcadores en directo y puntos que se actualizan solos durante el partido." },
  ];

  return (
    <div className="grid gap-20">
      {/* Hero */}
      <section className="relative -mx-4 overflow-hidden px-4 pb-4 pt-8 sm:rounded-3xl">
        <div aria-hidden className="spotlight pointer-events-none absolute inset-0" />
        <div aria-hidden className="pitch-grid pointer-events-none absolute inset-0 opacity-[0.05]" />
        <div className="relative grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
          <div className="grid gap-5 text-center lg:text-left">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.3em] text-[var(--color-arena)]">{eyebrow}</p>
            <h1 className="font-display text-5xl !leading-[0.95] tracking-tight sm:text-7xl">{title}</h1>
            <p className="font-editorial text-lg italic text-[var(--color-muted-foreground)] sm:text-xl">{subtitle}</p>
            <div className="flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Button asChild size="lg" className="h-14 px-8 font-display text-lg uppercase tracking-[0.1em] shadow-[var(--shadow-arena)]">
                <Link href="/quinielas">Crear mi quiniela gratis</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-14 px-8">
                <Link href="/quinielas">Tengo un código</Link>
              </Button>
            </div>
            <p className="text-xs text-[var(--color-muted-foreground)]">Sin apuestas, sin dinero y sin premios: se compite por puntos. Compras opcionales para grupos grandes.</p>
          </div>

          {feature && fmt && (
            <Reveal variant="up" className="relative">
              <div className="pointer-events-none absolute -bottom-10 -left-14 z-10 hidden lg:block">
                <Mascot idle className="h-36" />
              </div>
              <Link
                href={matchPath(show!.comp.slug, feature)}
                className="relative grid gap-5 overflow-hidden rounded-2xl border border-[var(--color-arena)]/50 bg-[var(--color-surface)] p-6 shadow-[var(--shadow-arena)] transition hover:-translate-y-1"
              >
                <div aria-hidden className="halftone pointer-events-none absolute inset-0 opacity-[0.05]" />
                <p className="relative font-mono text-[0.6rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)]">
                  {show!.upcoming ? "Próximo partido" : "Último partido"} · {feature.roundName}
                </p>
                <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                  <div className="grid justify-items-center gap-2 text-center">
                    <Crest name={feature.home} crestPath={feature.homeCrest} color={feature.homeColor} size={72} />
                    <span className="line-clamp-2 font-display text-lg !leading-[1.1]">{feature.home}</span>
                  </div>
                  <span className="font-display text-5xl text-[var(--color-arena)] glow-arena">
                    {feature.status === "finished" || feature.status === "live" ? `${feature.homeScore}-${feature.awayScore}` : "VS"}
                  </span>
                  <div className="grid justify-items-center gap-2 text-center">
                    <Crest name={feature.away} crestPath={feature.awayCrest} color={feature.awayColor} size={72} />
                    <span className="line-clamp-2 font-display text-lg !leading-[1.1]">{feature.away}</span>
                  </div>
                </div>
                <p className="relative text-center font-mono text-xs uppercase tracking-[0.16em] text-[var(--color-muted-foreground)]">{fmt.format(feature.kickoffAt)}</p>
                <div className="relative flex items-center justify-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-bg)]/60 px-4 py-2 text-sm">
                  <span className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-[var(--color-muted-foreground)]">¿Cómo queda?</span>
                  <b className="font-display text-lg">Pronostícalo</b>
                </div>
              </Link>
            </Reveal>
          )}
        </div>
      </section>

      {/* Ticker */}
      <div className="-mx-4 overflow-hidden border-y border-[var(--color-border)] bg-[var(--color-surface)] py-3" aria-hidden>
        <div className="marquee flex w-max gap-10 whitespace-nowrap font-mono text-xs uppercase tracking-[0.28em] text-[var(--color-muted-foreground)]">
          {[...TICKER, ...TICKER].map((t, i) => (
            <span key={i} className="flex items-center gap-10">
              {t} <span className="text-[var(--color-arena)]">●</span>
            </span>
          ))}
        </div>
      </div>

      {/* Cómo funciona */}
      <section className="grid gap-6">
        <h2 className="text-center font-display text-4xl tracking-tight">Así de fácil</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 90} className="relative grid gap-3 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
              <span className="absolute -right-2 -top-6 font-display text-[7rem] leading-none text-[var(--color-arena)]/10">{i + 1}</span>
              <span className="grid size-11 place-items-center rounded-full border border-[var(--color-arena)]/30 bg-[var(--color-arena)]/10 text-[var(--color-arena)]">
                <s.icon className="size-5" />
              </span>
              <h3 className="font-display text-2xl tracking-tight">{s.title}</h3>
              <p className="text-sm text-[var(--color-muted-foreground)]">{s.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Qué es y para qué pide datos: requisito de la verificación de marca de Google OAuth */}
      <section className="grid gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <h2 className="font-display text-3xl tracking-tight">Qué es {BRAND.name}</h2>
        <p className="text-sm">
          {BRAND.name} es una aplicación web para organizar quinielas de futbol entre amigos, familias y empresas. Creas un grupo, cada participante pronostica los partidos de la jornada y la aplicación calcula los puntos y el ranking con los resultados reales. El calendario, la tabla y los partidos se pueden ver sin cuenta.
        </p>
        <h3 className="font-display text-xl tracking-tight">Por qué te pedimos iniciar sesión</h3>
        <p className="text-sm">
          La cuenta solo hace falta para crear una quiniela o unirte a una: sirve para guardar tus pronósticos y tus puntos. Puedes entrar con un código por correo o con Google. Si usas Google, recibimos tu nombre, tu correo, tu foto de perfil y el identificador de tu cuenta, y los usamos para crear tu cuenta y reconocerte al volver. No accedemos a tu Gmail, tus contactos ni tus archivos, y no vendemos tus datos.{" "}
          <Link href="/privacidad" className="text-[var(--color-arena)] underline">Lee la política de privacidad</Link>.
        </p>
      </section>

      {/* Modos */}
      <section className="grid gap-4 sm:grid-cols-2">
        <Reveal className="grid gap-4 rounded-2xl border border-[var(--color-arena)]/50 bg-[color-mix(in_oklch,var(--color-arena)_5%,var(--color-surface))] p-6">
          <p className="font-mono text-[0.6rem] uppercase tracking-[0.28em] text-[var(--color-arena)]">Modo marcador</p>
          <h3 className="font-display text-3xl tracking-tight">Clava el resultado</h3>
          <ul className="grid gap-2 text-sm">
            {[
              ["Marcador exacto", 5],
              ["Ganador y los goles de un equipo", 3],
              ["Ganador (o empate)", 2],
              ["Solo los goles de un equipo", 1],
            ].map(([k, v]) => (
              <li key={k} className="flex items-center justify-between gap-3 border-b border-dashed border-[var(--color-border)] pb-2 last:border-0">
                <span>{k}</span>
                <b className="font-display text-2xl text-[var(--color-arena)]">+{v}</b>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={90} className="grid content-start gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
          <p className="font-mono text-[0.6rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)]">Modo solo ganador</p>
          <h3 className="font-display text-3xl tracking-tight">1 · X · 2</h3>
          <p className="text-sm text-[var(--color-muted-foreground)]">Local, empate o visita: 1 punto por acierto. La más rápida para grupos grandes y para quien no quiere complicarse.</p>
          <div className="grid grid-cols-3 gap-2">
            {["1", "X", "2"].map((d, i) => (
              <span key={d} className={`grid place-items-center rounded-lg border py-4 font-display text-4xl ${i === 0 ? "border-[var(--color-arena)] bg-[var(--color-arena)] text-white shadow-[var(--shadow-arena)]" : "border-[var(--color-border)]"}`}>
                {d}
              </span>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Cifras */}
      <section className="grid grid-cols-3 gap-3 text-center">
        {[
          { to: 10, label: "participantes gratis" },
          { to: 250, label: "personas por quiniela" },
          { to: 2, label: "modos de juego" },
        ].map((k) => (
          <div key={k.label} className="grid gap-1">
            <Counter to={k.to} className="font-display text-5xl text-[var(--color-arena)] glow-arena sm:text-7xl" />
            <span className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-[var(--color-muted-foreground)]">{k.label}</span>
          </div>
        ))}
      </section>

      {/* Oficina */}
      <Reveal className="relative grid gap-6 overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-10">
        <div aria-hidden className="halftone pointer-events-none absolute inset-0 opacity-[0.04]" />
        <div className="relative grid gap-3">
          <p className="flex items-center gap-2 font-mono text-[0.6rem] uppercase tracking-[0.28em] text-[var(--color-arena)]">
            <Building2 className="size-4" /> Para empresas
          </p>
          <h2 className="font-display text-4xl tracking-tight">La quiniela de la oficina</h2>
          <ul className="grid gap-2 text-sm">
            {["Hasta 250 participantes por quiniela", "Ranking por departamentos", "Anuncio fijado para todo el equipo", "El logo de tu empresa en la app", "Exporta el ranking y paga con factura"].map((f) => (
              <li key={f} className="flex items-start gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-[var(--color-arena)]" /> {f}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative grid gap-2 sm:w-64">
          {["🚀 Marketing", "💼 Ventas", "🛠️ Producto"].map((d, i) => (
            <div key={d} className="flex items-center justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]/60 px-4 py-3">
              <span className="text-sm">{d}</span>
              <span className={`font-display text-2xl ${i === 0 ? "text-[var(--color-arena)]" : ""}`}>{i + 1}</span>
            </div>
          ))}
        </div>
      </Reveal>

      {/* Liga MX en directo */}
      {show && fmt && (
        <section className="grid gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-4xl tracking-tight">
              {show.comp.name}, {show.upcoming ? "lo que viene" : "lo último"}
            </h2>
            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/${show.comp.slug}/calendario`}>
                  <CalendarDays className="size-4" /> Calendario
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={`/${show.comp.slug}/tabla`}>
                  <ListOrdered className="size-4" /> Tabla
                </Link>
              </Button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {show.matches.map((m) => (
              <Link key={m.id} href={matchPath(show.comp.slug, m)} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 transition hover:border-[var(--color-arena)]/50">
                <span className="flex min-w-0 items-center justify-end gap-2 text-right text-sm">
                  <span className="truncate">{m.home}</span>
                  <Crest name={m.home} crestPath={m.homeCrest} color={m.homeColor} size={32} />
                </span>
                <span className="grid justify-items-center">
                  {m.status === "finished" || m.status === "live" ? (
                    <b className="font-display text-2xl">
                      {m.homeScore}-{m.awayScore}
                    </b>
                  ) : (
                    <span className="w-16 text-center font-mono text-[0.58rem] uppercase leading-tight tracking-[0.08em] text-[var(--color-muted-foreground)]">{fmt.format(m.kickoffAt)}</span>
                  )}
                </span>
                <span className="flex min-w-0 items-center gap-2 text-sm">
                  <Crest name={m.away} crestPath={m.awayCrest} color={m.awayColor} size={32} />
                  <span className="truncate">{m.away}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Extras */}
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: Trophy, title: "Podio y estadísticas", text: "Ranking con movimientos, tu evolución jornada a jornada y quién clavó cada marcador." },
          { icon: Share2, title: "Presume tu jornada", text: "Comparte tu resultado en WhatsApp con una imagen lista para el grupo." },
          { icon: Radio, title: "Directo sin recargar", text: "El marcador y tus puntos provisionales se actualizan solos." },
        ].map((f, i) => (
          <Reveal key={f.title} delay={i * 80} className="grid gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
            <f.icon className="size-6 text-[var(--color-arena)]" />
            <h3 className="font-display text-xl tracking-tight">{f.title}</h3>
            <p className="text-sm text-[var(--color-muted-foreground)]">{f.text}</p>
          </Reveal>
        ))}
      </section>

      {/* FAQ */}
      <section className="grid gap-3">
        <h2 className="font-display text-4xl tracking-tight">Preguntas frecuentes</h2>
        {FAQ.slice(0, 5).map((f) => (
          <details key={f.q} className="group rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
              {f.q}
              <ChevronDown className="size-5 shrink-0 text-[var(--color-muted-foreground)] transition group-open:rotate-180" />
            </summary>
            <p className="mt-2 text-sm text-[var(--color-muted-foreground)]">{f.a}</p>
          </details>
        ))}
        <Link href="/faq" className="text-sm text-[var(--color-arena)] underline">
          Ver todas las preguntas
        </Link>
      </section>

      {/* CTA final */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--color-arena)]/50 bg-[color-mix(in_oklch,var(--color-arena)_8%,var(--color-surface))] p-8 text-center">
        <div aria-hidden className="spotlight pointer-events-none absolute inset-0" />
        <div className="relative grid justify-items-center gap-4">
          <Mascot idle halo className="h-36" />
          <h2 className="font-display text-4xl !leading-[1.05] tracking-tight sm:text-5xl">¿Quién sabe más de futbol en tu grupo?</h2>
          <Button asChild size="lg" className="h-14 px-8 font-display text-lg uppercase tracking-[0.1em] shadow-[var(--shadow-arena)]">
            <Link href="/quinielas">Crear mi quiniela gratis</Link>
          </Button>
          <p className="text-xs text-[var(--color-muted-foreground)]">{BRAND.tagline}.</p>
        </div>
      </section>
    </div>
  );
}
