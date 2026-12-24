import { Mascot } from "@/components/v2/mascot";

/** 404 y errores: mismo encuadre, con salida clara. */
export function LostScreen({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid min-h-[70dvh] max-w-lg content-center justify-items-center gap-5 px-4 text-center">
      <Mascot className="h-44" />
      <h1 className="text-balance font-display text-5xl sm:text-6xl">{title}</h1>
      <p className="text-pretty text-[var(--color-muted-foreground)]">{text}</p>
      <div className="flex flex-wrap justify-center gap-2 pt-2">{children}</div>
    </div>
  );
}
