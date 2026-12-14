// File 46 — components/shell/user-chip.tsx
// What it does: the person's initials, name and a detail line, with the log-out button, at the foot of a sidebar.

import { LogoutButton } from "./logout-button";

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/** Who is signed in, with log out. Sits at the foot of every sidebar. */
export function UserChip({ name, detail }: { name: string; detail: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-marigold-soft text-secondary font-bold text-marigold-ink">{initials(name)}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-secondary font-semibold text-ink">{name}</span>
        <span className="block truncate text-caption text-ink-soft">{detail}</span>
      </span>
      <LogoutButton compact />
    </div>
  );
}
