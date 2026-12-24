"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Código en casillas. Debajo hay UN solo campo real: el autorrelleno del SMS o
 * correo, el pegado y los lectores de pantalla funcionan como en cualquier campo.
 */
export function CodeInput({
  value,
  onChange,
  length = 6,
  max = length,
  numeric = false,
  invalid = false,
  label,
  name,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  length?: number;
  max?: number;
  numeric?: boolean;
  invalid?: boolean;
  label: string;
  name?: string;
  disabled?: boolean;
}) {
  const [focus, setFocus] = useState(false);
  const boxes = Math.max(length, Math.min(max, value.length));
  return (
    <div className={cn("relative", invalid && "shake")}>
      <input
        aria-label={label}
        name={name}
        value={value}
        disabled={disabled}
        autoFocus
        inputMode={numeric ? "numeric" : "text"}
        autoComplete={numeric ? "one-time-code" : "off"}
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        aria-invalid={invalid || undefined}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onChange={(e) => onChange(e.target.value.toUpperCase().replace(numeric ? /\D/g : /[^A-Z0-9]/g, "").slice(0, max))}
        className="absolute inset-0 z-10 size-full cursor-text opacity-0"
      />
      <div aria-hidden className="flex justify-center gap-2">
        {Array.from({ length: boxes }, (_, i) => (
          <span
            key={i}
            className={cn(
              "grid aspect-[4/5] max-w-14 flex-1 place-items-center rounded-xl border-2 font-display text-4xl transition-[border-color,background-color] duration-150",
              invalid ? "border-[var(--color-danger)]" : focus && i === Math.min(value.length, boxes - 1) ? "border-[var(--color-arena)] bg-[var(--color-surface-3)]" : value[i] ? "border-[var(--color-border-strong)] bg-[var(--color-surface-3)]" : "border-[var(--color-border)] bg-[var(--color-surface-2)]",
            )}
          >
            {value[i] && (
              <span key={value[i]} className="digit-up">
                {value[i]}
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
