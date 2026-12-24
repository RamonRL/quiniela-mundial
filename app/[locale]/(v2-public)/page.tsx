import { Landing } from "@/components/v2/landing";
import { BRAND } from "@/lib/brand";

export const revalidate = 3600;
export const metadata = {
  title: { absolute: `${BRAND.name} · Quiniela Liga MX gratis con amigos, sin apuestas` },
  description: `${BRAND.tagline}. Crea tu quiniela de la Liga MX, invita a tus amigos o a tu oficina y compite por puntos en un ranking en vivo.`,
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <Landing
      title="La quiniela de la Liga MX con tus amigos"
      subtitle="Pronostica cada partido, invita a tu grupo y mira cómo se mueve el ranking con cada gol. Gratis y sin apuestas."
    />
  );
}
