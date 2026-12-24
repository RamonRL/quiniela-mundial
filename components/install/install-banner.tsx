"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { X } from "lucide-react";

const KEY = "qm:install-banner-dismissed";

/** Invita a instalar la app en móvil. No sale si ya está instalada o si se cerró una vez. */
export function InstallBanner() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(KEY) === "1";
    } catch {}
    const installed = matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setVisible(!dismissed && !installed && matchMedia("(pointer: coarse)").matches);
  }, []);
  if (!visible) return null;
  return (
    <aside className="flex items-center gap-4 rounded-2xl bg-[var(--color-surface-2)] p-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.png" alt="" className="size-14 shrink-0 rounded-xl" loading="lazy" />
      <Link href="/instalar" className="press min-w-0 flex-1">
        <span className="block font-semibold">Instala QuiniFut</span>
        <span className="block text-sm text-[var(--color-muted-foreground)]">Como una app, sin descargar nada. Ver cómo</span>
      </Link>
      <button
        type="button"
        aria-label="No mostrar más"
        onClick={() => {
          try {
            localStorage.setItem(KEY, "1");
          } catch {}
          setVisible(false);
        }}
        className="press -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-[var(--color-muted-foreground)]"
      >
        <X className="size-5" />
      </button>
    </aside>
  );
}
