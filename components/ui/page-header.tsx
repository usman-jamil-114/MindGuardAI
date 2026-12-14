// File 41 — components/ui/page-header.tsx
// What it does: PageHeader (title + description) and Panel (the white rounded card) used on admin and counselor
// pages.

import type { ReactNode } from "react";

/** One header pattern for every console page: title, one-line purpose, actions on the right. */
export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      <div className="min-w-0">
        <h1 className="text-h1 text-ink">{title}</h1>
        {description && <p className="mt-2 max-w-[70ch] text-body leading-relaxed text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Surface panel with a hairline border. `flush` removes padding for tables and lists. */
export function Panel({ children, flush = false, className = "" }: { children: ReactNode; flush?: boolean; className?: string }) {
  return (
    <section className={`rounded-[var(--radius-panel)] border border-line bg-surface ${flush ? "overflow-hidden" : "p-6"} ${className}`}>{children}</section>
  );
}
