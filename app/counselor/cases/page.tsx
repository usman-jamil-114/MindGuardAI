// File 118 — app/counselor/cases/page.tsx
// What it does: the Cases page (/counselor/cases): active cases of the counselor's campus, highest risk first, then the
// longest waiting.

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { RiskBadge, StatusBadge, waited } from "@/components/counselor/badges";
import { PageHeader, Panel } from "@/components/ui/page-header";
import { activeCases, registration, requireCounselor } from "@/lib/counselor/queries";

export const metadata = { title: "Cases" };
export const dynamic = "force-dynamic";

/** The list of active cases of the counselor's campus. */
export default async function CasesPage() {
  const me = await requireCounselor();
  const cases = await activeCases(me.campusId);
  return (
    <div className="max-w-5xl">
      <PageHeader title="Cases" description="Active cases on your campus. Highest risk first, then whoever has waited longest." />
      {cases.length === 0 ? (
        <Panel>
          <p className="text-body font-semibold text-ink">No active cases</p>
          <p className="mt-1 text-secondary text-ink-soft">When a student&apos;s message is assessed as high risk, the case appears here and you get an alert.</p>
        </Panel>
      ) : (
        <Panel flush className="overflow-x-auto">
          <table className="w-full text-secondary">
            <thead>
              <tr className="border-b border-line text-caption font-semibold text-ink-soft">
                <th className="px-5 py-3 text-start">Student</th>
                <th className="px-5 py-3 text-start">Risk</th>
                <th className="px-5 py-3 text-start">Status</th>
                <th className="px-5 py-3 text-start">Waiting</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {cases.map((c) => (
                <tr key={c.id} className="hover:bg-surface-2 transition-colors duration-300">
                  <td className="px-5 py-3.5">
                    <Link href={`/counselor/cases/${c.id}`} className="block">
                      <span className="block font-semibold text-ink">{c.student.name}</span>
                      <span className="block text-caption tabular-nums text-ink-soft">{registration(c.student.studentProfile)}</span>
                    </Link>
                  </td>
                  <td className="px-5 py-3.5">
                    <RiskBadge level={c.riskLevel} />
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={c.status} />
                    {c.acknowledgedBy && <span className="ms-2 text-caption text-ink-soft">by {c.acknowledgedBy.name}</span>}
                  </td>
                  <td className={`px-5 py-3.5 tabular-nums ${c.status === "OPEN" ? "font-semibold text-signal" : "text-ink-soft"}`}>{waited(c.openedAt)}</td>
                  <td className="px-5 py-3.5 text-end">
                    <Link href={`/counselor/cases/${c.id}`} className="inline-flex items-center gap-0.5 text-secondary font-semibold text-green-ink underline-offset-4 hover:underline">
                      Open <ChevronRight size={16} aria-hidden />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
    </div>
  );
}
