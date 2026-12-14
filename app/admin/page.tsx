// File 75 — app/admin/page.tsx
// What it does: the admin overview: numbers (students, counselors, on call, open cases) and what needs attention (no
// helplines, nobody on call at a campus, counselors waiting for approval).

import Link from "next/link";
import { ChevronRight, LifeBuoy, PhoneOff, UserCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { PageHeader, Panel } from "@/components/ui/page-header";

export const metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

/** The admin overview. */
export default async function AdminOverview() {
  const [students, counselors, pending, openCases, campuses, helplines] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT", status: "ACTIVE" } }),
    prisma.user.count({ where: { role: "COUNSELOR", status: "ACTIVE" } }),
    prisma.user.count({ where: { role: "COUNSELOR", status: "PENDING_APPROVAL" } }),
    prisma.case.count({ where: { status: { in: ["OPEN", "ACKNOWLEDGED"] } } }),
    prisma.campus.findMany({
      select: { id: true, name: true, users: { where: { role: "COUNSELOR", status: "ACTIVE", counselorProfile: { isOnCall: true } }, select: { id: true } } },
    }),
    prisma.knowledgeRecord.findMany({ where: { type: "HELPLINE", active: true, phone: { not: null } }, select: { campusId: true } }),
  ]);
  const onCall = campuses.reduce((n, c) => n + c.users.length, 0);
  const uncovered = campuses.filter((c) => c.users.length === 0);
  // A campus sees the helplines made for all campuses plus its own. One with none shows students no numbers at all.
  const hasGlobalHelpline = helplines.some((h) => h.campusId === null);
  const noHelplines = hasGlobalHelpline ? [] : campuses.filter((c) => !helplines.some((h) => h.campusId === c.id));
  const noHelplineAnywhere = helplines.length === 0;

  const attention = [
    ...(noHelplineAnywhere
      ? [
          {
            icon: <LifeBuoy size={18} />,
            tone: "signal" as const,
            title: "No helplines added",
            body: "Students see no phone numbers on the Help page or next to a risk warning.",
            href: "/admin/helplines",
            cta: "Add helpline",
          },
        ]
      : noHelplines.map((c) => ({
          icon: <LifeBuoy size={18} />,
          tone: "signal" as const,
          title: `No helpline for ${c.name.replace(/^COMSATS University Islamabad, /, "")}`,
          body: "Students there see no phone numbers on the Help page or next to a risk warning.",
          href: "/admin/helplines",
          cta: "Add helpline",
        }))),
    ...uncovered.map((c) => ({
      icon: <PhoneOff size={18} />,
      tone: "signal" as const,
      title: `No counselor on call at ${c.name.replace(/^COMSATS University Islamabad, /, "")}`,
      body: "High-risk students there will only see helplines.",
      href: "/admin/on-call",
      cta: "Set roster",
    })),
    ...(pending
      ? [{ icon: <UserCheck size={18} />, tone: "warn" as const, title: `${pending} counselor${pending > 1 ? "s" : ""} waiting for approval`, body: "Check each person is real counseling staff.", href: "/admin/approvals", cta: "Review" }]
      : []),
  ];

  const stats: Array<[string, number]> = [
    ["Active students", students],
    ["Active counselors", counselors],
    ["On call now", onCall],
    ["Open cases", openCases],
  ];

  return (
    <div className="max-w-5xl">
      <PageHeader title="Overview" description="What needs your attention." />

      <dl className="grid grid-cols-2 overflow-hidden rounded-[var(--radius-panel)] border border-line bg-surface lg:grid-cols-4">
        {stats.map(([label, value], i) => (
          <div key={label} className={`px-5 py-4 ${i > 0 ? "border-s border-line" : ""} ${i >= 2 ? "border-t border-line lg:border-t-0" : ""}`}>
            <dt className="text-secondary font-medium text-ink-soft">{label}</dt>
            <dd className="mt-1 text-h2 font-bold tabular-nums text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8">
        <section>
          <h2 className="mb-3 text-body font-bold text-ink">Needs attention</h2>
          {attention.length === 0 ? (
            <Panel>
              <p className="text-body text-ink-soft">Nothing needs you right now.</p>
            </Panel>
          ) : (
            <Panel flush>
              <ul className="divide-y divide-line">
                {attention.map((a) => (
                  <li key={a.title}>
                    <Link href={a.href} className="group flex items-start gap-3.5 px-5 py-4 hover:bg-surface-2 transition-colors duration-300">
                      <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full ${a.tone === "signal" ? "bg-signal-soft text-signal" : "bg-warn-soft text-warn"}`}>
                        {a.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-body font-semibold text-ink">{a.title}</span>
                        <span className="block text-secondary text-ink-soft">{a.body}</span>
                      </span>
                      <span className="mt-1 inline-flex items-center gap-0.5 text-secondary font-semibold text-green-ink">
                        {a.cta}
                        <ChevronRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </section>
      </div>
    </div>
  );
}
