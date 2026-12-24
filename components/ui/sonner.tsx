"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster(props: ToasterProps) {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      theme={resolvedTheme === "light" ? "light" : "dark"}
      position="top-center"
      offset="calc(env(safe-area-inset-top) + 0.75rem)"
      style={
        {
          "--normal-bg": "var(--color-surface-3)",
          "--normal-border": "var(--color-border-strong)",
          "--normal-text": "var(--color-foreground)",
          "--border-radius": "0.875rem",
          fontFamily: "var(--font-sans)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
}
