// File 105 — app/help/page.tsx
// What it does: the Help page (/help), open to everyone even when logged out. It lists the verified helplines of the
// student's campus (every number comes from the database) and the guidance texts.

import Link from "next/link";
import { Phone } from "lucide-react";
import { prisma } from "@/lib/db";
import { SiteHeader } from "@/components/shell/site-header";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata = { title: "Get help now" };
export const dynamic = "force-dynamic";

/**
 * Get Help Now (). Open to everyone, even when logged out.
 * Every phone number comes from KnowledgeRecord ; none are written in code.
 */
export default async function HelpPage() {
  const user = await getCurrentUser();
  const campusFilter = user?.campusId ? [{ campusId: null }, { campusId: user.campusId }] : [{ campusId: null }];
  const [helplines, guidance] = await Promise.all([
    prisma.knowledgeRecord.findMany({ where: { type: "HELPLINE", active: true, OR: campusFilter }, orderBy: [{ sortOrder: "asc" }, { title: "asc" }] }),
    prisma.knowledgeRecord.findMany({ where: { type: "GUIDANCE", active: true, OR: campusFilter }, orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <div className="min-h-dvh">
      <SiteHeader
        hideHelp
        right={
          user?.role === "STUDENT" ? (
            <Link href="/chat" className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full transition-colors duration-300 px-3 text-secondary font-semibold text-ink-soft hover:bg-surface-2">
              Back to chat
            </Link>
          ) : undefined
        }
      />
      <main className="mx-auto max-w-2xl px-5 pb-20 pt-12">
        <h1 className="text-h1 text-ink">You don&apos;t have to handle this alone.</h1>
        <p className="mt-3 text-body text-ink-soft">If you are in danger right now, call first. Tap a number to call it.</p>

        <ul className="mt-8 space-y-3">
          {helplines.map((h) => (
            <li key={h.id}>
              <a
                href={h.phone ? `tel:${h.phone}` : undefined}
                className="group flex items-center gap-4 rounded-[var(--radius-panel)] border border-signal/25 bg-surface p-4 transition-colors hover:bg-signal-soft sm:p-5"
              >
                <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full bg-signal text-white">
                  <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-signal/20 [animation-duration:2.4s]" />
                  <Phone size={24} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-h2 font-bold leading-none tabular-nums text-signal">{h.phone}</span>
                  <span className="mt-1.5 block text-body font-semibold text-ink">{h.title}</span>
                  <span className="block text-secondary text-ink-soft">{h.body}</span>
                </span>
                <span className="hidden rounded-full bg-signal-soft px-3.5 py-1.5 text-secondary font-semibold text-signal transition-transform duration-300 group-hover:translate-x-0.5 sm:block">Call</span>
              </a>
            </li>
          ))}
          {helplines.length === 0 && (
            <li className="rounded-[var(--radius-panel)] border border-line bg-surface p-5 text-ink-soft">
              No helplines have been added yet. Run the database seed to add them.
            </li>
          )}
        </ul>

        {guidance.map((g) => (
          <section key={g.id} className="mt-10">
            <h2 className="text-h3 text-ink">{g.title}</h2>
            <p className="mt-2 text-body leading-relaxed text-ink">{g.body}</p>
          </section>
        ))}
      </main>
    </div>
  );
}
