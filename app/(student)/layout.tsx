// File 67 — app/(student)/layout.tsx
// What it does: the student frame: sidebar with New chat, Account, Recents, the Help button and the student's name.
// Only students can open it. On small screens the same sidebar is a drawer from the right and "Get help now" stays in
// the top bar.

import Link from "next/link";
import type { ReactNode } from "react";
import { Plus, User } from "lucide-react";
import { getTranslations } from "@/lib/messages";
import { prisma } from "@/lib/db";
import { Logo } from "@/components/brand/logo";
import { ConversationList } from "@/components/chat/conversation-list";
import { HelpButton } from "@/components/shell/help-button";
import { NavLink } from "@/components/shell/nav-link";
import { ResponsiveShell } from "@/components/shell/responsive-shell";
import { UserChip } from "@/components/shell/user-chip";
import { listConversations } from "@/lib/chat/queries";
import { requireRole } from "@/lib/auth/session";

/** One sidebar with one scrollbar: New chat, Account, then Recents. The Help button and the user sit at the foot. */
export default async function StudentLayout({ children }: { children: ReactNode }) {
  const user = await requireRole(["STUDENT"]);
  const [t, tc, tchat, profile, conversations] = await Promise.all([
    getTranslations("nav"),
    getTranslations("common"),
    getTranslations("chat"),
    prisma.studentProfile.findUnique({ where: { userId: user.id }, select: { term: true, year: true, program: true, rollNo: true } }),
    listConversations(user.id),
  ]);
  const reg = profile?.term && profile.year ? `${profile.term}${String(profile.year).slice(2)}-${profile.program ?? ""}-${profile.rollNo ?? ""}` : user.email;

  const brand = (
    <Link href="/" className="inline-block rounded-md">
      <Logo />
    </Link>
  );

  const sidebar = (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* The only scrollbar in the sidebar */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        <nav className="space-y-1" aria-label="Main">
          <Link
            href="/chat/new"
            className="group flex h-11 w-full items-center gap-3 rounded-[var(--radius-control)] px-3 text-body font-medium text-ink-soft transition-colors hover:bg-surface-2/60 hover:text-ink"
          >
            <Plus size={20} aria-hidden className="shrink-0 text-marigold" />
            {tchat("newChatShort")}
          </Link>
          <NavLink href="/account" icon={<User size={20} />}>
            {t("account")}
          </NavLink>
        </nav>
        <ConversationList items={conversations} />
      </div>
      <div className="shrink-0 space-y-4 border-t border-line p-4">
        <HelpButton variant="row" />
        <UserChip name={user.name} detail={reg} />
      </div>
    </div>
  );

  return (
    <ResponsiveShell breakpoint="md" brand={brand} mobileActions={<HelpButton />} sidebar={sidebar} menuLabel={tc("menu")} closeLabel={tc("closeMenu")}>
      <main className="flex min-h-0 flex-1 flex-col">{children}</main>
    </ResponsiveShell>
  );
}
