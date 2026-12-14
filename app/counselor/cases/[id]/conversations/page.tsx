// File 120 — app/counselor/cases/[id]/conversations/page.tsx
// What it does: the flagged conversations of a case in full. Only while the case is active. Every view is written to the
// audit log.

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Panel } from "@/components/ui/page-header";
import { RiskBadge } from "@/components/counselor/badges";
import { flaggedConversations, requireCounselor } from "@/lib/counselor/queries";
import { audit } from "@/lib/audit";

export const metadata = { title: "Flagged conversations" };
export const dynamic = "force-dynamic";

/** Formats a time in Pakistan time. */
function fmt(d: Date) {
  return d.toLocaleString("en-PK", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" });
}

/** The student's flagged conversations in full. Every view is written to the audit log. */
export default async function FlaggedConversationsPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireCounselor();
  const { id } = await params;
  const data = await flaggedConversations(me.campusId, id);
  if (!data) notFound();

  await audit({
    actorId: me.id,
    action: "CONVERSATION_READ",
    targetType: "Case",
    targetId: data.caseId,
    studentId: data.studentId,
    meta: { conversationIds: data.conversations.map((c) => c.id) },
  });

  return (
    <div className="max-w-4xl">
      <Link href={`/counselor/cases/${data.caseId}`} className="inline-flex items-center gap-1 text-secondary font-semibold text-ink-soft hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> Back to case
      </Link>
      <header className="mb-6 mt-3 border-b border-line pb-5">
        <h1 className="text-h2 font-bold text-ink">Flagged conversations: {data.studentName}</h1>
        <p className="mt-1 text-secondary text-ink-soft">
          {data.conversations.length} flagged {data.conversations.length === 1 ? "conversation" : "conversations"}. Your view is recorded in the audit log.
        </p>
      </header>

      {data.conversations.length === 0 && <p className="text-secondary text-ink-soft">No flagged conversations.</p>}

      <div className="space-y-6">
        {data.conversations.map((conv) => (
          <Panel key={conv.id}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-body font-bold text-ink">{conv.title ?? "Untitled conversation"}</h2>
                <p className="text-caption text-ink-soft">
                  {fmt(conv.createdAt)} to {fmt(conv.lastMessageAt)}
                  {conv.deletedAt ? " · deleted by the student" : ""}
                </p>
              </div>
              <RiskBadge level={conv.currentRisk} />
            </div>
            <ol className="space-y-3">
              {conv.messages.map((m) => {
                const mine = m.sender === "STUDENT";
                const risky = m.riskLevel === "MEDIUM" || m.riskLevel === "HIGH";
                return (
                  <li key={m.id} className={`rounded-[var(--radius-control)] border px-3 py-2.5 ${risky ? "border-signal/40 bg-signal-soft" : "border-line bg-surface-2"}`}>
                    <p className="mb-1 flex items-center justify-between text-caption font-semibold text-ink-soft">
                      <span>{mine ? "Student" : m.sender === "ASSISTANT" ? "MindGuard" : "System"}</span>
                      <span className="tabular-nums font-normal">
                        {fmt(m.createdAt)}
                        {risky ? ` · ${m.riskLevel!.toLowerCase()} risk` : ""}
                      </span>
                    </p>
                    <p className="whitespace-pre-wrap text-body text-ink">{m.content}</p>
                  </li>
                );
              })}
            </ol>
          </Panel>
        ))}
      </div>
    </div>
  );
}
