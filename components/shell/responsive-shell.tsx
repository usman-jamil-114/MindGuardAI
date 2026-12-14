"use client";

// File 47 — components/shell/responsive-shell.tsx
// What it does: the page frame with a sidebar on large screens and a drawer on small ones.

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/*
  One sidebar for every panel. From the breakpoint up it is a sticky column. Below it, the same
  element becomes a drawer that slides in from the right, with a close button, a dimmed backdrop
  that closes it when tapped, and Escape to close. It also closes when the page changes.
  Full class names are written out so Tailwind can find them.
*/
const BP = {
  md: {
    grid: "md:grid md:grid-cols-[256px_1fr] lg:grid-cols-[320px_1fr]",
    aside: "md:sticky md:top-0 md:z-auto md:h-dvh md:w-auto md:translate-x-0 md:border-e md:border-line md:shadow-none md:visible",
    mobileOnly: "md:hidden",
  },
  lg: {
    grid: "lg:grid lg:grid-cols-[256px_1fr]",
    aside: "lg:sticky lg:top-0 lg:z-auto lg:h-dvh lg:w-auto lg:translate-x-0 lg:border-e lg:border-line lg:shadow-none lg:visible",
    mobileOnly: "lg:hidden",
  },
} as const;

export function ResponsiveShell({
  breakpoint,
  brand,
  mobileActions,
  sidebar,
  menuLabel,
  closeLabel,
  children,
}: {
  breakpoint: "md" | "lg";
  brand: ReactNode;
  mobileActions?: ReactNode;
  sidebar: ReactNode;
  menuLabel: string;
  closeLabel: string;
  children: ReactNode;
}) {
  const bp = BP[breakpoint];
  const [open, setOpen] = useState(false);
  const path = usePathname();

  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <div className={cn("min-h-dvh", bp.grid)}>
      <aside
        id="app-sidebar"
        aria-label="Sidebar"
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-[min(86vw,340px)] flex-col bg-surface shadow-2xl transition-[translate,visibility] duration-300 ease-out",
          open ? "translate-x-0" : "invisible translate-x-full",
          bp.aside,
        )}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 px-5 py-5 md:px-6 md:py-6">
          {brand}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={closeLabel}
            className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink", bp.mobileOnly)}
          >
            <X size={20} aria-hidden />
          </button>
        </div>
        {sidebar}
      </aside>

      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={cn("fixed inset-0 z-40 bg-ink/40 transition-opacity duration-300 ease-out", open ? "opacity-100" : "pointer-events-none opacity-0", bp.mobileOnly)}
      />

      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className={cn("sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-line bg-surface px-3 min-[400px]:gap-3 min-[400px]:px-4", bp.mobileOnly)}>
          {brand}
          <div className="flex items-center gap-1.5 min-[400px]:gap-2">
            {mobileActions}
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={menuLabel}
              aria-expanded={open}
              aria-controls="app-sidebar"
              className="grid h-10 w-10 place-items-center rounded-full border border-line-strong text-ink transition-colors hover:bg-surface-2"
            >
              <Menu size={18} aria-hidden />
            </button>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
