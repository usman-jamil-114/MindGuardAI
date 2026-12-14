// File 119 — app/counselor/cases/[id]/page.tsx
// What it does: one case: why the risk was raised, background summary, actions, contact details (only while the case is
// active), and the timeline.

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { CaseActions } from "@/components/counselor/case-actions";
import { RiskBadge, StatusBadge, waited } from "@/components/counselor/badges";
import { Panel } from "@/components/ui/page-header";
import { caseDetail, requireCounselor } from "@/lib/counselor/queries";

export const metadata = { title: "Case" };
export const dynamic = "force-dynamic";

/** Formats a time in Pakistan time. */
function fmt(d: Date | null) {
  return d
    ? d.toLocaleString("en-PK", {
        timeZone: "Asia/Karachi",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "-";
}

/** One case: why it was raised, background, actions, contact and timeline. */
export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireCounselor();
  const { id } = await params;
  const c = await caseDetail(me.campusId, id);
  if (!c) notFound();
  const s = c.summary;

  return (
    <div className="max-w-6xl">
      <Link href="/counselor/cases" className="inline-flex items-center gap-1 text-secondary font-semibold text-ink-soft hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> Cases
      </Link>

      <header className="mb-6 mt-3 flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="text-h2 font-bold text-ink">{c.student.name}</h1>
          <p className="mt-1 text-secondary tabular-nums text-ink-soft">
            {c.reg} · opened {fmt(c.openedAt)} · waiting {waited(c.openedAt, c.acknowledgedAt ?? c.resolvedAt ?? new Date())}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <RiskBadge level={c.riskLevel} />
          <StatusBadge status={c.status} />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Panel>
            <h2 className="text-body font-bold text-ink">Why the risk was raised</h2>
            {c.warningSigns.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {c.warningSigns.map((w) => (
                  <span key={w} className="rounded-full bg-signal-soft px-2.5 py-1 text-secondary font-medium text-signal">
                    {w}
                  </span>
                ))}
              </div>
            )}
            <table className="mt-4 w-full text-secondary">
              <thead>
                <tr className="border-b border-line text-caption font-semibold text-ink-soft">
                  <th className="py-2 text-start">Assessment</th>
                  <th className="py-2 text-start">Level</th>
                  <th className="py-2 text-start">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {(s.passes ?? []).map((p) => (
                  <tr key={p.pass}>
                    <td className="py-2.5 pe-4 align-top text-ink-soft">Pass {p.pass}</td>
                    <td className="py-2.5 pe-4 align-top font-semibold text-ink">{p.ok ? p.level : "Failed (counted as medium)"}</td>
                    <td className="py-2.5 align-top text-ink">{p.reason}</td>
                  </tr>
                ))}
                <tr>
                  <td className="py-2.5 pe-4 align-top text-ink-soft">Keywords</td>
                  <td className="py-2.5 pe-4 align-top font-semibold text-ink">{s.keywordMatches?.length ? "Matched" : "None"}</td>
                  <td className="py-2.5 align-top text-ink">{s.keywordMatches?.join(", ") || "-"}</td>
                </tr>
              </tbody>
            </table>
            <p className="mt-3 text-caption text-ink-faint">The final level is the highest of the three assessments; keywords can only raise it.</p>
          </Panel>

          <Panel>
            <h2 className="text-body font-bold text-ink">Background summary</h2>
            <p className="mt-2 text-body leading-relaxed text-ink">
              {s.contextCard ?? "No background summary yet. The memory agent writes it once the student has more history."}
            </p>
            {c.latestMood.length > 0 && (
              <p className="mt-3 text-secondary text-ink-soft">
                Recent wellness scores:{" "}
                <span className="tabular-nums text-ink">
                  {c.latestMood
                    .map((m) => m.wellnessScore)
                    .reverse()
                    .join(" → ")}
                </span>{" "}
                (out of 10)
              </p>
            )}
          </Panel>

          {(c.status === "OPEN" || c.status === "ACKNOWLEDGED") && <Panel>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-body font-bold text-ink">Read the flagged conversations</h2>
                <p className="mt-1 text-secondary text-ink-soft">All of this student&apos;s flagged conversations in full. Your view is recorded in the audit log.</p>
              </div>
              <Link href={`/counselor/cases/${c.id}/conversations`} className="shrink-0 font-semibold text-ok hover:underline">
                Open
              </Link>
            </div>
          </Panel>}
        </div>

        <aside className="space-y-6">
          <Panel>
            <h2 className="mb-3 text-body font-bold text-ink">{c.status === "OPEN" || c.status === "ACKNOWLEDGED" ? "Actions" : "Outcome"}</h2>
            <CaseActions caseId={c.id} status={c.status} />
            {c.outcomeNote && <p className="text-secondary text-ink">{c.outcomeNote}</p>}
            {(c.status === "RESOLVED" || c.status === "FALSE_POSITIVE") && <p className="mt-2 text-caption text-ink-soft">Closed {fmt(c.resolvedAt)}</p>}
          </Panel>

          {/* contact details only while the case is open or acknowledged */}
          <Panel>
            <h2 className="mb-3 text-body font-bold text-ink">Contact</h2>
            {c.contact ? (
              <div className="space-y-2">
                <p className="flex items-center gap-2 text-secondary text-ink">
                  <Mail size={16} className="text-ink-faint" aria-hidden />
                  <a href={`mailto:${c.contact.email}`} className="hover:underline">
                    {c.contact.email}
                  </a>
                </p>
                <p className="flex items-center gap-2 text-secondary text-ink">
                  <Phone size={16} className="text-ink-faint" aria-hidden />
                  {c.contact.phone ? (
                    <a href={`tel:${c.contact.phone}`} className="hover:underline">
                      {c.contact.phone}
                    </a>
                  ) : (
                    <span className="text-ink-soft">The student has not added a phone number.</span>
                  )}
                </p>
                <div className="border-t border-line pt-3">
                  <p className="text-caption font-semibold text-ink-soft">Emergency contact</p>
                  {c.contact.emergency.phone ? (
                    <p className="mt-1 text-secondary text-ink">
                      {c.contact.emergency.name}
                      {c.contact.emergency.relation ? ` (${c.contact.emergency.relation})` : ""} ·{" "}
                      <a href={`tel:${c.contact.emergency.phone}`} className="hover:underline">
                        {c.contact.emergency.phone}
                      </a>
                    </p>
                  ) : (
                    <p className="mt-1 text-secondary text-ink-soft">The student has not added an emergency contact.</p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-secondary text-ink-soft">Contact details are shown only while a case is open or acknowledged.</p>
            )}
          </Panel>

          <Panel>
            <h2 className="mb-3 text-body font-bold text-ink">Timeline</h2>
            <ol className="space-y-2.5 text-secondary">
              <li>
                <span className="font-semibold text-ink">Opened</span> <span className="text-ink-soft">{fmt(c.openedAt)}</span>
              </li>
              {c.alerts.map((a, i) => (
                <li key={i} className="text-ink-soft">
                  Alert to {a.counselor.name} by {a.channel.toLowerCase().replace("_", "-")}:{" "}
                  <span className={a.status === "FAILED" ? "font-semibold text-signal" : "text-ink"}>{a.status.toLowerCase()}</span>
                </li>
              ))}
              {c.acknowledgedAt && (
                <li>
                  <span className="font-semibold text-ink">Acknowledged</span>{" "}
                  <span className="text-ink-soft">
                    {fmt(c.acknowledgedAt)}
                    {c.acknowledgedBy ? ` by ${c.acknowledgedBy.name}` : ""}
                  </span>
                </li>
              )}
              {c.resolvedAt && (
                <li>
                  <span className="font-semibold text-ink">Closed</span> <span className="text-ink-soft">{fmt(c.resolvedAt)}</span>
                </li>
              )}
            </ol>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
