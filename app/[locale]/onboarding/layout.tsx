import { FullMessages } from "@/components/v1-messages";

/** Ruta de la v1: necesita todas las traducciones en cliente. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <FullMessages>{children}</FullMessages>;
}
