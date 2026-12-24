"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useTheme } from "next-themes";
import { Camera, Monitor, Moon, Sun, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AvatarCropDialog } from "@/components/profile/avatar-crop-dialog";
import { Button } from "@/components/ui/button";
import { Face } from "@/components/v2/ranking";
import { cn } from "@/lib/utils";
import { removeAvatarAction, saveTimezoneAction, uploadAvatarAction } from "./actions";

export function AvatarPicker({ url, name, compact = false }: { url: string | null; name: string; compact?: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<string | null>(null);
  const [current, setCurrent] = useState(url);
  const [pending, start] = useTransition();

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > 20 * 1024 * 1024) return void toast.error("La foto supera 20 MB.");
    setSource(URL.createObjectURL(f));
  }

  return (
    <div className="flex items-center gap-5">
      <button type="button" onClick={() => input.current?.click()} className="press group relative shrink-0 rounded-full" aria-label={current ? "Cambiar foto" : "Añadir foto"}>
        <Face row={{ name, avatarUrl: current }} className={compact ? "size-16 text-2xl" : "size-24 text-4xl"} />
        <span className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full border-2 border-[var(--color-bg)] bg-[var(--color-brand)] text-white">
          <Camera className="size-4" />
        </span>
      </button>
      {!compact && <div className="grid gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()} disabled={pending}>
          {current ? "Cambiar foto" : "Subir foto"}
        </Button>
        {current && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() =>
              start(async () => {
                await removeAvatarAction();
                setCurrent(null);
                router.refresh();
              })
            }
          >
            <Trash2 className="size-4" /> Quitar
          </Button>
        )}
      </div>}
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onFile} />
      <AvatarCropDialog
        open={!!source}
        sourceUrl={source}
        pending={pending}
        onCancel={() => setSource(null)}
        onConfirm={(file) =>
          start(async () => {
            const fd = new FormData();
            fd.set("avatar", file);
            const r = await uploadAvatarAction(fd);
            if (!r.ok) return void toast.error(r.error ?? "No se pudo subir.");
            setCurrent(r.avatarUrl ?? null);
            setSource(null);
            toast.success("Foto actualizada");
            router.refresh();
          })
        }
      />
    </div>
  );
}

export function ThemePicker() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const opts = [
    { v: "dark", label: "Noche", icon: Moon },
    { v: "light", label: "Día", icon: Sun },
    { v: "system", label: "Automático", icon: Monitor },
  ] as const;
  return (
    <div className="grid grid-cols-3 gap-2">
      {opts.map(({ v, label, icon: Icon }) => {
        const on = mounted && theme === v;
        return (
          <button
            key={v}
            type="button"
            onClick={() => setTheme(v)}
            aria-pressed={on}
            className={cn("press grid gap-2 rounded-2xl p-1.5 pb-3 text-center", on ? "bg-[var(--color-foreground)] text-[var(--color-bg)]" : "bg-[var(--color-surface)] hover:bg-[var(--color-surface-2)]")}
          >
            {/* Miniatura de la app en cada tema; la automática enseña los dos. */}
            <span aria-hidden className="grid h-24 overflow-hidden rounded-xl" style={{ background: v === "dark" ? "#07090f" : v === "light" ? "#f8f3ea" : "linear-gradient(115deg, #07090f 50%, #f8f3ea 50%)" }}>
              <span className="grid content-center gap-1.5 px-3">
                <span className="h-2.5 w-1/2 rounded-full" style={{ background: v === "light" ? "#17110b" : "#f4efe6" }} />
                <span className="h-5 rounded-md bg-[var(--color-brand)]" />
                <span className="h-2 w-3/4 rounded-full bg-[#8b8f99]/60" />
              </span>
            </span>
            <span className="flex items-center justify-center gap-1.5 text-sm font-semibold">
              <Icon className="hidden size-4 min-[380px]:block" /> {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const ZONES = [
  ["", "La de cada liga (recomendado)"],
  ["America/Mexico_City", "Centro de México (CDMX)"],
  ["America/Monterrey", "Monterrey"],
  ["America/Tijuana", "Tijuana / Pacífico"],
  ["America/Hermosillo", "Sonora"],
  ["America/Cancun", "Quintana Roo"],
  ["America/Guatemala", "Guatemala"],
  ["America/El_Salvador", "El Salvador"],
  ["America/Tegucigalpa", "Honduras"],
  ["America/Costa_Rica", "Costa Rica"],
  ["America/Panama", "Panamá"],
  ["America/Los_Angeles", "EE. UU. Pacífico"],
  ["America/Chicago", "EE. UU. Centro"],
  ["America/New_York", "EE. UU. Este"],
  ["Europe/Madrid", "España"],
] as const;

export function TimezonePicker({ current }: { current: string | null }) {
  const [value, setValue] = useState(current ?? "");
  const [pending, start] = useTransition();
  const detected = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "";
  return (
    <div className="grid gap-2">
      <select
        value={value}
        disabled={pending}
        onChange={(e) => {
          const v = e.target.value;
          setValue(v);
          start(async () => {
            const r = await saveTimezoneAction(v);
            if (r.ok) toast.success("Horarios actualizados");
            else toast.error("Zona horaria no válida");
          });
        }}
        aria-label="Zona horaria" className="h-12 w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] px-3"
      >
        {ZONES.map(([v, label]) => (
          <option key={v} value={v}>
            {label}
          </option>
        ))}
        {value && !ZONES.some(([v]) => v === value) && <option value={value}>{value}</option>}
      </select>
      {detected && detected !== value && (
        <button type="button" className="min-h-11 w-fit text-left text-sm font-semibold text-[var(--color-arena)] hover:underline" onClick={() => start(async () => void (await saveTimezoneAction(detected), setValue(detected)))}>
          Usar la de este dispositivo ({detected})
        </button>
      )}
    </div>
  );
}
