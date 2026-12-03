"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useTheme } from "next-themes";
import { Camera, Monitor, Moon, Sun, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AvatarCropDialog } from "@/components/profile/avatar-crop-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn, initials } from "@/lib/utils";
import { removeAvatarAction, saveTimezoneAction, uploadAvatarAction } from "./actions";

export function AvatarPicker({ url, name }: { url: string | null; name: string }) {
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
      <button type="button" onClick={() => input.current?.click()} className="group relative rounded-full" aria-label="Cambiar foto">
        <Avatar className="size-24 border-2 border-[var(--color-border-strong)] ring-4 ring-[var(--color-arena)]/20 transition group-hover:ring-[var(--color-arena)]/50">
          {current ? <AvatarImage src={current} alt="" /> : null}
          <AvatarFallback className="font-display text-3xl">{initials(name)}</AvatarFallback>
        </Avatar>
        <span className="absolute -bottom-1 -right-1 grid size-9 place-items-center rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-arena)] text-white shadow-[var(--shadow-arena)]">
          <Camera className="size-4" />
        </span>
      </button>
      <div className="grid gap-2">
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
      </div>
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
    { v: "dark", label: "Estadio", sub: "Oscuro", icon: Moon },
    { v: "light", label: "Papel", sub: "Claro", icon: Sun },
    { v: "system", label: "Automático", sub: "Como tu dispositivo", icon: Monitor },
  ] as const;
  return (
    <div className="grid grid-cols-3 gap-2">
      {opts.map(({ v, label, sub, icon: Icon }) => {
        const on = mounted && theme === v;
        return (
          <button
            key={v}
            type="button"
            onClick={() => setTheme(v)}
            aria-pressed={on}
            className={cn(
              "grid justify-items-center gap-1 rounded-xl border p-3 text-center transition",
              on ? "border-[var(--color-arena)] bg-[color-mix(in_oklch,var(--color-arena)_8%,transparent)]" : "border-[var(--color-border)] hover:border-[var(--color-arena)]/50",
            )}
          >
            <Icon className={cn("size-5", on ? "text-[var(--color-arena)]" : "text-[var(--color-muted-foreground)]")} />
            <span className="font-display text-base leading-tight">{label}</span>
            <span className="text-[0.65rem] text-[var(--color-muted-foreground)]">{sub}</span>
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
        className="h-11 w-full rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 text-sm"
      >
        {ZONES.map(([v, label]) => (
          <option key={v} value={v}>
            {label}
          </option>
        ))}
        {value && !ZONES.some(([v]) => v === value) && <option value={value}>{value}</option>}
      </select>
      {detected && detected !== value && (
        <button type="button" className="w-fit text-xs text-[var(--color-arena)] hover:underline" onClick={() => start(async () => void (await saveTimezoneAction(detected), setValue(detected)))}>
          Usar la de este dispositivo ({detected})
        </button>
      )}
    </div>
  );
}
