import type { Metadata } from "next";
import Link from "next/link";
import { BrandWordmark } from "@/components/brand/brand-wordmark";
import { InstallExperience } from "@/components/install/install-experience";

export const metadata: Metadata = {
  title: "Instalar la app",
  description: "Instala QuiniFut en tu teléfono en dos toques, sin tienda de apps.",
  // Landing de utilidad, no contenido SEO.
  robots: { index: false, follow: true },
  alternates: { canonical: "/instalar" },
};

export default function InstalarPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-8 bg-[var(--color-bg)] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+1rem)]">
      <header className="flex h-12 items-center justify-between">
        <Link href="/" aria-label="Inicio">
          <BrandWordmark priority className="h-8 w-auto" />
        </Link>
        <Link href="/quinielas" className="press flex h-11 items-center px-2 text-sm font-semibold text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]">
          Ahora no
        </Link>
      </header>
      <InstallExperience />
    </main>
  );
}
