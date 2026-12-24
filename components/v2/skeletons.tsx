import { Skeleton as S } from "@/components/ui/skeleton";

/** Esqueletos con la forma real de cada pantalla: al llegar los datos nada salta de sitio. */
const times = (n: number) => Array.from({ length: n }, (_, i) => i);

const Title = ({ w = "w-56" }: { w?: string }) => (
  <div className="grid gap-3">
    <S className={`h-11 max-w-full sm:h-14 ${w}`} />
    <S className="h-4 w-64 max-w-full" />
  </div>
);

const Screen = ({ children }: { children: React.ReactNode }) => (
  <div role="status" className="grid gap-6">
    <span className="sr-only">Cargando…</span>
    {children}
  </div>
);

export const PoolsSkeleton = () => (
  <Screen>
    <Title />
    <div className="grid gap-3 sm:grid-cols-2">
      {times(3).map((i) => (
        <S key={i} className="h-40 rounded-2xl" />
      ))}
    </div>
  </Screen>
);

export const HomeSkeleton = () => (
  <Screen>
    <Title w="w-72" />
    <S className="h-72 rounded-3xl" />
    <div className="grid gap-3 sm:grid-cols-2">
      <S className="h-24 rounded-2xl" />
      <S className="h-24 rounded-2xl" />
    </div>
    <div className="grid gap-2">
      {times(5).map((i) => (
        <S key={i} className="h-12" />
      ))}
    </div>
  </Screen>
);

export const RoundSkeleton = () => (
  <Screen>
    <Title w="w-44" />
    <div className="flex gap-2 overflow-hidden">
      {times(9).map((i) => (
        <S key={i} className="h-10 w-14 shrink-0 rounded-xl" />
      ))}
    </div>
    <S className="h-16 rounded-2xl" />
    <div className="grid gap-3 lg:grid-cols-2">
      {times(4).map((i) => (
        <S key={i} className="h-44 rounded-2xl" />
      ))}
    </div>
  </Screen>
);

export const RankingSkeleton = () => (
  <Screen>
    <Title w="w-44" />
    <div className="grid grid-cols-3 items-end gap-2 sm:gap-4">
      <S className="h-40 rounded-t-2xl" />
      <S className="h-52 rounded-t-2xl" />
      <S className="h-32 rounded-t-2xl" />
    </div>
    <div className="grid gap-2">
      {times(7).map((i) => (
        <S key={i} className="h-14" />
      ))}
    </div>
  </Screen>
);

export const ChatSkeleton = () => (
  <Screen>
    <Title w="w-32" />
    <div className="grid gap-3">
      {["w-52", "w-40", "ml-auto w-48", "w-60", "ml-auto w-32"].map((w, i) => (
        <S key={i} className={`h-12 rounded-2xl ${w}`} />
      ))}
    </div>
  </Screen>
);

export const FormSkeleton = () => (
  <Screen>
    <Title w="w-52" />
    {times(3).map((i) => (
      <S key={i} className="h-36 rounded-2xl" />
    ))}
  </Screen>
);

/** Pantallas a pantalla completa (paso a paso, crear, unirse). */
export const FocusSkeleton = () => (
  <div role="status" className="mx-auto grid min-h-dvh w-full max-w-lg content-center gap-6 px-4">
    <span className="sr-only">Cargando…</span>
    <S className="mx-auto h-10 w-56" />
    <S className="h-72 rounded-3xl" />
    <S className="h-13 rounded-xl" />
  </div>
);
