// File 32 — lib/utils.ts
// What it does: the cn() helper that joins Tailwind class names and resolves conflicts between them.

import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/*
  The type scale in globals.css (text-display … text-caption) is a set of font sizes. Without this,
  tailwind-merge reads them as text colours and drops the real colour next to them (e.g. a
  button's text-brand-ink).
*/
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["display", "h1", "h2", "h3", "lead", "body", "secondary", "caption"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
