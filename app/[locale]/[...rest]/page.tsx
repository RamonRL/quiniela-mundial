import { notFound } from "next/navigation";

/** Cualquier URL desconocida cae en app/[locale]/not-found.tsx, con nuestro diseño. */
export default function Unknown() {
  notFound();
}
