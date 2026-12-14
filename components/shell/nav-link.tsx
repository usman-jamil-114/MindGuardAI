"use client";

// File 44 — components/shell/nav-link.tsx
// What it does: one sidebar link that highlights itself when its page is open.

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function NavLink({
  href,
  exact = false,
  icon,
  children,
  variant = "rail",
  badge,
}: {
  href: string;
  exact?: boolean;
  icon: ReactNode;
  children: ReactNode;
  variant?: "rail" | "tab";
  badge?: ReactNode;
}) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(href + "/");
  if (variant === "tab") {
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn("flex flex-1 flex-col items-center gap-1 pb-2 pt-2.5 text-caption font-semibold transition-colors", active ? "text-ink" : "text-ink-faint")}
      >
        <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", active && "bg-surface-2 text-marigold")}>{icon}</span>
        {children}
      </Link>
    );
  }
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-11 items-center gap-3 rounded-[var(--radius-control)] px-3 text-body transition-colors",
        active ? "bg-surface-2 font-semibold text-ink" : "font-medium text-ink-soft hover:bg-surface-2/60 hover:text-ink",
      )}
    >
      <span className={cn("shrink-0", active ? "text-marigold" : "text-ink-faint group-hover:text-ink-soft")}>{icon}</span>
      <span className="flex-1 truncate">{children}</span>
      {badge}
    </Link>
  );
}
