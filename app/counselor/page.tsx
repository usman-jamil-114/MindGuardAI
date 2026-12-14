// File 78 — app/counselor/page.tsx
// What it does: the counselor dashboard (/counselor): open cases, average time to acknowledge, students with declining
// mood, average wellness, the active cases and cases per week.

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { RiskBadge, StatusBadge, waited } from "@/components/counselor/badges";
import { PageHeader, Panel } from "@/components/ui/page-header";
import { activeCases, campusStats, registration, requireCounselor } from "@/lib/counselor/queries";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

/** The dashboard of the counselor's campus. */
export default async function CounselorDashboard() {
  const me = await requireCounselor();
  const [stats, cases] = await Promise.all([campusStats(me.campusId), activeCases(me.campusId)]);
  const maxWeek = Math.max(1, ...stats.weeks);
  const tiles: Array<[string, string]> = [
    ["Open cases", String(stats.open)],
    ["Avg. time to acknowledge", stats.ackMinutes === null ? "-" : stats.ackMinutes < 60 ? `${stats.ackMinutes} min` : `${Math.round(stats.ackMinutes / 6) / 10} h`],
    ["Students with declining mood", String(stats.declining)],
    ["Avg. wellness, last 7 days", stats.avgWellness === null ? "-" : `${stats.avgWellness} / 10`],
  ];

  return (
    <div className="max-w-5xl">
      <PageHeader title={`Hello, ${me.name.replace(/^Dr\.?\s+/, "").split(" ")[0]}`} description="Your campus at a glance." />
      <dl className="grid grid-cols-2 overflow-hidden rounded-[var(--radius-panel)] border border-line bg-surface lg:grid-cols-4">
        {tiles.map(([label, value], i) => (
          <div key={label} className={`px-5 py-4 ${i > 0 ? "border-s border-line" : ""} ${i >= 2 ? "border-t border-line lg:border-t-0" : ""}`}>
            <dt className="text-secondary font-medium text-ink-soft">{label}</dt>
            <dd className="mt-1 text-h2 font-bold tabular-nums text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-body font-bold text-ink">Active cases</h2>
            <Link href="/counselor/cases" className="text-secondary font-semibold text-green-ink underline-offset-4 hover:underline">All cases</Link>
          </div>
          <Panel flush>
            {cases.length === 0 ? (
              <p className="px-5 py-4 text-body text-ink-soft">No active cases right now.</p>
            ) : (
              <ul className="divide-y divide-line">
                {cases.slice(0, 5).map((c) => (
                  <li key={c.id}>
                    <Link href={`/counselor/cases/${c.id}`} className="group flex items-center gap-3 px-5 py-3.5 hover:bg-surface-2 transition-colors duration-300">
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-ink">{c.student.name}</span>
                        <span className="block text-caption tabular-nums text-ink-soft">{registration(c.student.studentProfile)} · waiting {waited(c.openedAt)}</span>
                      </span>
                      <RiskBadge level={c.riskLevel} />
                      <StatusBadge status={c.status} />
                      <ChevronRight size={16} className="text-ink-faint" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </section>

        <section>
          <h2 className="mb-3 text-body font-bold text-ink">Cases per week</h2>
          <Panel>
            <div className="flex h-36 items-end gap-4" role="img" aria-label={`Cases in the last four weeks: ${stats.weeks.join(", ")}`}>
              {stats.weeks.map((n, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-secondary font-semibold tabular-nums text-ink">{n}</span>
                  <div className="w-full rounded-t-xl bg-brand" style={{ height: `${Math.max(4, (n / maxWeek) * 96)}px`, opacity: i === 3 ? 1 : 0.45 }} />
                  <span className="text-caption text-ink-faint">{i === 3 ? "This week" : `${3 - i} wk ago`}</span>
                </div>
              ))}
            </div>
          </Panel>
        </section>
      </div>
    </div>
  );
}
