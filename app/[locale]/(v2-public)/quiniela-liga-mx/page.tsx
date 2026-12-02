import { Landing } from "@/components/v2/landing";

export const revalidate = 3600;
export const metadata = {
  title: "Quiniela Liga MX Clausura 2027 · Gratis y sin apuestas",
  description:
    "Haz tu quiniela de la Liga MX Clausura 2027 con amigos, familia o la oficina. Gratis hasta 10 participantes, sin apuestas ni premios: se compite por puntos.",
  alternates: { canonical: "/quiniela-liga-mx" },
};

export default function QuinielaLigaMx() {
  return (
    <Landing
      eyebrow="Liga MX · Clausura 2027"
      title="Quiniela Liga MX gratis, sin apuestas"
      subtitle="Pronostica cada jornada y la liguilla con tus amigos o tu oficina. Ranking en vivo y marcadores en directo."
    />
  );
}
