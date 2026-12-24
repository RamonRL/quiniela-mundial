import Link from "next/link";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { HeroPlay, LiveDemo, type PlayTeam } from "@/components/v2/landing-play";
import { Mascot } from "@/components/v2/mascot";
import { CreateCta, MatchCard } from "@/components/v2/public-ui";
import { Section } from "@/components/v2/section";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";
import { FAQ } from "@/lib/v2/legal-content";
import { currentSeason, getCompetition, seasonSchedule } from "@/lib/v2/public";

/** Próximos partidos reales de la Liga MX (o los últimos jugados) para la portada. */
async function showcase() {
  const comp = await getCompetition("liga-mx");
  const season = comp ? await currentSeason(comp.id) : null;
  if (!comp || !season) return null;
  const all = await seasonSchedule(season.id);
  const upcoming = all.filter((m) => m.status !== "finished").slice(0, 6);
  return { comp, season, matches: upcoming.length ? upcoming : all.slice(-6).reverse(), upcoming: upcoming.length > 0 };
}

const STEPS = [
  { title: "Crea tu quiniela", text: "Ponle nombre y elige cómo se juega: con marcador o solo quién gana. Tarda un minuto." },
  { title: "Invita a tu grupo", text: "Manda el enlace, el código o el QR por WhatsApp. Entran sin descargar nada." },
  { title: "Vive la jornada", text: "Cada gol mueve los puntos de todos en el momento, sin recargar la página." },
];

/**
 * Landing de QuiniFut (home y landings de campaña). Requisitos de
 * docs/v2/PUBLICIDAD.md: "sin apuestas" arriba del todo, mención de
 * compras opcionales y ninguna referencia a dinero (sin premios).
 */
export async function Landing({ title, subtitle }: { title: string; subtitle: string }) {
  const show = await showcase();
  const next = show?.upcoming ? show.matches.find((m) => m.status === "scheduled" && m.home && m.away) : undefined;
  const sample = next ?? show?.matches.find((m) => m.home && m.away);
  const teams = (m: NonNullable<typeof sample>): [PlayTeam, PlayTeam] => [
    { name: m.home!, crest: m.homeCrest, color: m.homeColor },
    { name: m.away!, crest: m.awayCrest, color: m.awayColor },
  ];
  const when = next && new Intl.DateTimeFormat("es-MX", { timeZone: show!.comp.defaultTz, weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }).format(next.kickoffAt);

  return (
    <div className="grid grid-cols-1 gap-20 sm:gap-28">
      <section className="grid items-center gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        <div className="grid justify-items-start gap-5">
          <h1 className="text-balance font-display text-6xl sm:text-8xl">{title}</h1>
          <p className="max-w-lg text-pretty text-lg text-[var(--color-muted-foreground)] sm:text-xl">{subtitle}</p>
          <div className="flex w-full flex-col gap-2 in-data-[in]:hidden sm:w-auto sm:flex-row">
            <Button asChild size="lg">
              <Link href="/quinielas/nueva">Crear mi quiniela gratis <ArrowRight /></Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/quinielas/unirme">Tengo un código</Link>
            </Button>
          </div>
          <Button asChild size="lg" className="hidden in-data-[in]:inline-flex">
            <Link href="/quinielas">Ir a mis quinielas <ArrowRight /></Link>
          </Button>
          <p className="text-sm text-[var(--color-muted-foreground)]">Sin apuestas, sin dinero y sin premios: se compite por puntos. Compras opcionales para grupos grandes.</p>
        </div>
        {next && when && (
          <div className="relative">
            <Mascot className="absolute -left-24 bottom-0 z-10 hidden h-56 xl:block" />
            <HeroPlay home={teams(next)[0]} away={teams(next)[1]} when={when} round={next.roundName} />
          </div>
        )}
      </section>

      {sample && (
        <section className="grid grid-cols-1 gap-6">
          <div className="grid gap-2">
            <h2 className="font-display text-4xl sm:text-6xl">Mete un gol y mira el ranking</h2>
            <p className="max-w-xl text-pretty text-[var(--color-muted-foreground)] sm:text-lg">
              Así se vive una jornada. Tú pusiste 2-1: marca los goles y verás quién sube, quién baja y por qué.
            </p>
          </div>
          <LiveDemo home={teams(sample)[0]} away={teams(sample)[1]} />
          <p className="max-w-xl text-pretty text-sm text-[var(--color-muted-foreground)]">
            ¿Lo quieren más fácil? Elijan el modo solo ganador: local, empate o visita, y un punto por acierto.
          </p>
        </section>
      )}

      <section className="grid gap-8">
        <h2 className="font-display text-4xl sm:text-6xl">Lista en un minuto</h2>
        <ol className="grid gap-8 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4 sm:grid sm:content-start">
              <span aria-hidden className="w-10 shrink-0 font-display text-6xl text-[var(--color-arena)] sm:text-8xl">{i + 1}</span>
              <div className="grid content-start gap-1">
                <h3 className="font-display text-2xl">{s.title}</h3>
                <p className="text-pretty text-[var(--color-muted-foreground)]">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {show && (
        <Section title={show.upcoming ? "Lo que viene en la Liga MX" : "Lo último de la Liga MX"} href={`/${show.comp.slug}/calendario`} more="Calendario">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {show.matches.map((m) => (
              <MatchCard key={m.id} m={m} compSlug={show.comp.slug} tz={show.comp.defaultTz} date />
            ))}
          </div>
        </Section>
      )}

      <section className="grid items-center gap-8 rounded-3xl bg-[var(--color-surface)] p-6 sm:p-10 md:grid-cols-2 md:gap-12">
        <div className="grid gap-4">
          <h2 className="text-balance font-display text-4xl sm:text-6xl">La quiniela de la oficina</h2>
          <ul className="grid gap-2.5">
            {["Hasta 250 participantes", "Ranking por departamentos", "Un anuncio fijado para todo el equipo", "El logo de tu empresa en la app", "Ranking exportable y pago con factura"].map((f) => (
              <li key={f} className="flex items-start gap-3">
                <Check className="mt-0.5 size-5 shrink-0 text-[var(--color-success)]" strokeWidth={3} /> {f}
              </li>
            ))}
          </ul>
        </div>
        <figure className="grid gap-3">
          {[
            ["Ventas", 48],
            ["Marketing", 41],
            ["Sistemas", 37],
            ["Finanzas", 29],
          ].map(([d, v], i) => (
            <div key={d} className="grid gap-1">
              <span className="flex items-baseline justify-between font-semibold">
                {d} <span className="font-display text-3xl tabular">{v}</span>
              </span>
              <span className={`h-3 rounded-full ${i ? "bg-[var(--color-surface-3)]" : "bg-[var(--color-brand)]"}`} style={{ width: `${(Number(v) / 48) * 100}%` }} />
            </div>
          ))}
          <figcaption className="text-sm text-[var(--color-muted-foreground)]">Ejemplo: promedio de puntos por departamento</figcaption>
        </figure>
      </section>

      {/* Qué es y para qué pide datos: requisito de la verificación de marca de Google OAuth */}
      <section className="grid gap-x-12 gap-y-4 border-t border-[var(--color-border)] pt-10 md:grid-cols-2">
        <div className="grid content-start gap-3">
        <h2 className="font-display text-3xl">Qué es {BRAND.name}</h2>
        <p className="text-pretty text-[var(--color-muted-foreground)]">
          {BRAND.name} es una aplicación web para organizar quinielas de futbol entre amigos, familias y empresas. Creas un grupo, cada participante pronostica los partidos de la jornada y la aplicación calcula los puntos y el ranking con los resultados reales. El calendario, la tabla y los partidos se pueden ver sin cuenta.
        </p>
        </div>
        <div className="grid content-start gap-3">
        <h3 className="font-display text-3xl">Por qué te pedimos iniciar sesión</h3>
        <p className="text-pretty text-[var(--color-muted-foreground)]">
          La cuenta solo hace falta para crear una quiniela o unirte a una: sirve para guardar tus pronósticos y tus puntos. Puedes entrar con un código por correo o con Google. Si usas Google, recibimos tu nombre, tu correo, tu foto de perfil y el identificador de tu cuenta, y los usamos para crear tu cuenta y reconocerte al volver. No accedemos a tu Gmail, tus contactos ni tus archivos, y no vendemos tus datos.{" "}
          <Link href="/privacidad" className="text-[var(--color-arena)] underline">Lee la política de privacidad</Link>.
        </p>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-[1fr_1.6fr] md:gap-12">
        <div className="grid content-start gap-2">
          <h2 className="font-display text-4xl sm:text-5xl">Preguntas frecuentes</h2>
          <Link href="/faq" className="justify-self-start py-2 font-semibold text-[var(--color-arena)] hover:underline">Ver todas</Link>
        </div>
        <div className="divide-y divide-[var(--color-border)]">
          {FAQ.slice(0, 5).map((f) => (
            <details key={f.q} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="size-5 shrink-0 text-[var(--color-muted-foreground)] transition-transform duration-200 ease-snap group-open:rotate-180" />
              </summary>
              <p className="max-w-2xl text-pretty pb-5 text-[var(--color-muted-foreground)]">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <CreateCta />
    </div>
  );
}
