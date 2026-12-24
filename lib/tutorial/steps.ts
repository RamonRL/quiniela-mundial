/** Tour de bienvenida: cuatro paradas, en la pantalla real, una sola vez. Puro (con test). */
export type TutorialStep = {
  title: string;
  body: string;
  /** Selector del elemento a iluminar; `mobile` si en el teléfono es otro. */
  anchor?: { desktop: string; mobile?: string };
  /** Ruta a la que se navega al pasar de este paso. */
  goTo?: string;
  next: string;
};

const id = (x: string) => `[data-tutorial-id="${x}"]`;

export function tutorialSteps(poolId: number, mode: string): TutorialStep[] {
  return [
    {
      title: "Tu marcador en vivo",
      body: "El siguiente partido, con su cuenta atrás. Cuando ruede el balón, el resultado y tus puntos se mueven solos.",
      anchor: { desktop: id("v2-hero") },
      next: "Siguiente",
    },
    {
      title: "Aquí se pronostica",
      body: "El número te avisa de los partidos que te faltan esta semana.",
      anchor: { desktop: id("nav-pronosticar"), mobile: id("nav-pronosticar-mobile") },
      goTo: `/quinielas/${poolId}/jornada`,
      next: "Vamos a verlo",
    },
    {
      title: mode === "solo_ganador" ? "Toca al que gana" : "Pon los goles",
      body: `${mode === "solo_ganador" ? "Local, empate o visita: 1 punto por acierto." : "5 puntos si clavas el marcador; 3, 2 o 1 si te acercas."} Se guarda solo y puedes cambiarlo hasta que cierre.`,
      anchor: { desktop: id("v2-picks") },
      next: "Siguiente",
    },
    {
      title: "¿Prefieres ir uno por uno?",
      body: "El modo paso a paso te lleva partido a partido a pantalla completa. Tardas un minuto.",
      anchor: { desktop: id("v2-steps") },
      next: "¡A jugar!",
    },
  ];
}

// El tour de la v1 no cuenta: quien lo vio antes de QuiniFut ve este una vez.
const V2_LAUNCH = Date.parse("2026-12-01T00:00:00Z");

/**
 * ¿Arranca solo? Solo en la portada de una quiniela, si no consta como visto
 * (ni en la BD ni en este dispositivo) y si no arrancó ya en esta visita.
 */
export function shouldAutoStart(s: { path: string; seenAt: string | null; seenHere: boolean; startedNow: boolean }) {
  return !s.startedNow && !s.seenHere && (!s.seenAt || Date.parse(s.seenAt) < V2_LAUNCH) && /\/quinielas\/\d+$/.test(s.path);
}
