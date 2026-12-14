// File 49 — components/shell/staff-shell.tsx
// What it does: the sidebar frame for counselor and admin pages (grouped links, count badges, user chip).

import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { getTranslations } from "@/lib/messages";
import { NavLink } from "./nav-link";
import { ResponsiveShell } from "./responsive-shell";
import { UserChip } from "./user-chip";

export interface StaffNavItem {
  href: string;
  label: string;
  icon: ReactNode;
  exact?: boolean;
  count?: number;
  urgent?: boolean;
}
export interface StaffNavGroup {
  label?: string;
  items: StaffNavItem[];
}

function Count({ n, urgent }: { n?: number; urgent?: boolean }) {
  if (!n) return null;
  return (
    <span className={`rounded-full px-1.5 text-caption font-bold tabular-nums ${urgent ? "bg-signal text-white" : "bg-surface-2 text-ink-soft"}`}>{n}</span>
  );
}

/**
 * Console for counselors and admins: grouped sidebar, wide work area. Below the large breakpoint the same
 * sidebar is a drawer from the right (close button, closes on a tap outside it).
 */
export async function StaffShell({
  groups,
  user,
  roleLabel,
  status,
  children,
}: {
  groups: StaffNavGroup[];
  user: { name: string; email: string };
  roleLabel: string;
  status?: ReactNode;
  children: ReactNode;
}) {
  const tc = await getTranslations("common");
  const brand = (
    <Link href="/" className="inline-block rounded-md">
      <Logo sub={roleLabel} />
    </Link>
  );

  const sidebar = (
    <div className="flex min-h-0 flex-1 flex-col">
      {status && <div className="shrink-0 px-4 pb-4">{status}</div>}
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        <nav className="space-y-5" aria-label="Main">
          {groups.map((g, i) => (
            <div key={g.label ?? i}>
              {g.label && <p className="mb-1.5 px-3 text-caption font-semibold text-ink-faint">{g.label}</p>}
              <div className="space-y-0.5">
                {g.items.map((n) => (
                  <NavLink key={n.href} href={n.href} icon={n.icon} exact={n.exact} badge={<Count n={n.count} urgent={n.urgent} />}>
                    {n.label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </div>
      <div className="shrink-0 border-t border-line p-4">
        <UserChip name={user.name} detail={user.email} />
      </div>
    </div>
  );

  return (
    <ResponsiveShell breakpoint="lg" brand={brand} sidebar={sidebar} menuLabel={tc("menu")} closeLabel={tc("closeMenu")}>
      <main className="flex-1 px-5 py-8 lg:px-12 lg:py-12">{children}</main>
    </ResponsiveShell>
  );
}
