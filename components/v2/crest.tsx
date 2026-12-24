import { cn } from "@/lib/utils";

const BASE = process.env.NEXT_PUBLIC_DATA_BASE_URL;

/** URL del escudo en R2 al doble de la talla pintada (pantallas retina). */
export function crestUrl(crestPath: string | null | undefined, px: number) {
  if (!crestPath || !BASE) return null;
  const file = px <= 32 ? 64 : px <= 64 ? 128 : 256;
  return `${BASE}/${crestPath}-${file}.webp`;
}

function initialsOf(name: string) {
  const words = name.split(/\s+/).filter((w) => w.length > 2);
  return (words.slice(0, 2).map((w) => w[0]).join("") || name.slice(0, 2)).toUpperCase();
}

type Props = {
  name: string | null;
  crestPath?: string | null;
  color?: string | null;
  /** Lado en px. */
  size?: number;
  className?: string;
  /** Se ve nada más entrar: sin carga diferida. */
  priority?: boolean;
};

/** Escudo oficial (R2/CDN); sin escudo, iniciales sobre el color del club. Decorativo: el nombre va siempre al lado o en el aria-label. */
export function Crest({ name, crestPath, color, size = 36, className, priority }: Props) {
  const src = crestUrl(crestPath, size);
  const style = { width: size, height: size };
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- ya pre-dimensionado en R2, sin optimizador de Vercel
    return <img src={src} alt="" width={size} height={size} loading={priority ? "eager" : "lazy"} decoding="async" className={cn("shrink-0 object-contain", className)} style={style} />;
  }
  return (
    <span
      aria-hidden={!name}
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-black text-white", className)}
      style={{ ...style, background: color ?? "var(--color-muted-foreground)", fontSize: Math.max(9, size * 0.32) }}
    >
      {name ? initialsOf(name) : "?"}
    </span>
  );
}
