// File 104 — components/shell/help-button.tsx
// What it does: the "Get help now" button shown on every student screen. It opens the Help page with the verified phone
// numbers.

import Link from "next/link";
import { LifeBuoy } from "lucide-react";
import { getTranslations } from "@/lib/messages";
import { cn } from "@/lib/utils";

/** Visible on every student screen. `block` = full-width rail button, `compact` = top-bar pill. */
export async function HelpButton({ variant = "compact", className }: { variant?: "compact" | "block" | "row"; className?: string }) {
  const t = await getTranslations("common");
  return (
    <Link
      href="/help"
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-semibold transition-colors",
        variant === "block"
          ? "h-11 w-full rounded-full border border-signal/40 text-secondary text-signal hover:bg-signal-soft"
          : variant === "row"
            ? "h-11 min-w-0 flex-1 rounded-full border border-signal/40 px-3 text-secondary text-signal hover:bg-signal-soft md:h-10"
            : "h-9 rounded-full bg-signal px-3.5 text-secondary text-white hover:bg-signal/90",
        className,
      )}
    >
      <LifeBuoy size={16} aria-hidden className="shrink-0" />
      <span className="truncate">{t("getHelp")}</span>
    </Link>
  );
}
