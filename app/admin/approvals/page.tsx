// File 76 — app/admin/approvals/page.tsx
// What it does: the counselor approvals list (/admin/approvals) with Approve and Reject buttons.

import { prisma } from "@/lib/db";
import { initials } from "@/components/shell/user-chip";
import { SubmitButton } from "@/components/ui/submit-button";
import { PageHeader, Panel } from "@/components/ui/page-header";
import { decideCounselor } from "@/lib/admin/approval-actions";

export const metadata = { title: "Approvals" };
export const dynamic = "force-dynamic";

/** FR19-01..03. Staff and students share a domain, so check the name and email before approving. */
export default async function ApprovalsPage() {
  const pending = await prisma.user.findMany({
    where: { role: "COUNSELOR", status: "PENDING_APPROVAL" },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, createdAt: true, campus: { select: { name: true } } },
  });
  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Counselor approvals"
        description="Students and staff share the same email domain. Approve only people you know are counseling staff."
      />
      {pending.length === 0 ? (
        <Panel>
          <p className="text-body font-semibold text-ink">No one is waiting</p>
          <p className="mt-1 text-secondary text-ink-soft">When a counselor registers, they appear here and you get an email.</p>
        </Panel>
      ) : (
        <Panel flush>
          <ul className="divide-y divide-line">
            {pending.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-marigold-soft text-secondary font-bold text-marigold-ink">{initials(c.name)}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-body font-semibold text-ink">{c.name}</p>
                  <p className="text-secondary text-ink-soft">{c.email}</p>
                  <p className="mt-0.5 text-caption text-ink-faint">
                    {c.campus?.name ?? "No campus"} · Registered{" "}
                    {c.createdAt.toLocaleDateString("en-PK", { timeZone: "Asia/Karachi", dateStyle: "medium" })}
                  </p>
                </div>
                <form action={decideCounselor} className="flex gap-2">
                  <input type="hidden" name="userId" value={c.id} />
                  <SubmitButton name="decision" value="reject" variant="secondary" size="sm">
                    Reject
                  </SubmitButton>
                  <SubmitButton name="decision" value="approve" size="sm">
                    Approve
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
