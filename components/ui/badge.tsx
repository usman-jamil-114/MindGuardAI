// File 40 — components/ui/badge.tsx
// What it does: the small coloured Badge label.

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  neutral: "bg-surface-2 text-ink-soft",
  brand: "bg-brand-soft text-brand",
  signal: "bg-signal-soft text-signal",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
} as const;

export function Badge({ tone = "neutral", dot = false, children }: { tone?: keyof typeof tones; dot?: boolean; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-bold leading-none", tones[tone])}>
      {dot && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
