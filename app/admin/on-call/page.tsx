// File 124 — app/admin/on-call/page.tsx
// What it does: the on-call roster (/admin/on-call): who receives high-risk alerts on each campus. A campus with nobody
// on call is flagged.

import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { SubmitButton } from "@/components/ui/submit-button";
import { PageHeader, Panel } from "@/components/ui/page-header";
import { setOnCallByAdmin } from "@/lib/admin/on-call-actions";
import { requireRole } from "@/lib/auth/session";

export const metadata = { title: "On-call roster" };
export const dynamic = "force-dynamic";

/** Who receives high-risk alerts on each campus. A campus with nobody on call is flagged. */
export default async function OnCallPage() {
  await requireRole(["ADMIN"]);
  const campuses = await prisma.campus.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      code: true,
      users: {
        where: { role: "COUNSELOR", status: "ACTIVE" },
        orderBy: { name: "asc" },
        select: { id: true, name: true, email: true, counselorProfile: { select: { phone: true, isOnCall: true, updatedAt: true } } },
      },
    },
  });

  return (
    <div className="max-w-5xl">
      <PageHeader title="On-call roster" description="Counselors who receive high-risk alerts, by campus. Counselors usually set this themselves; you can change it here. Going on call needs a phone number." />
      <div className="space-y-4">
        {campuses.map((c) => {
          const onCall = c.users.filter((u) => u.counselorProfile?.isOnCall).length;
          return (
            <Panel key={c.id} flush>
              <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                <h2 className="font-bold text-ink">{c.name}</h2>
                {onCall ? <Badge tone="ok" dot>{onCall} on call</Badge> : <Badge tone="signal" dot>Nobody on call</Badge>}
              </div>
              <table className="w-full text-secondary">
                <tbody className="divide-y divide-line">
                  {c.users.map((u) => {
                    const p = u.counselorProfile;
                    return (
                      <tr key={u.id}>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-ink">{u.name}</p>
                          <p className="text-caption text-ink-soft">{u.email}</p>
                        </td>
                        <td className="px-3 py-3 tabular-nums text-ink-soft">{p?.phone ?? <span className="text-ink-faint">No phone</span>}</td>
                        <td className="px-3 py-3">{p?.isOnCall ? <Badge tone="ok">On call</Badge> : <Badge>Off</Badge>}</td>
                        <td className="px-5 py-3 text-end">
                          <form action={setOnCallByAdmin.bind(null, u.id, !p?.isOnCall)}>
                            <SubmitButton size="sm" variant={p?.isOnCall ? "secondary" : "primary"} disabled={!p?.isOnCall && !p?.phone} title={!p?.phone ? "Needs a phone number first" : undefined}>
                              {p?.isOnCall ? "Take off call" : "Put on call"}
                            </SubmitButton>
                          </form>
                        </td>
                      </tr>
                    );
                  })}
                  {c.users.length === 0 && (
                    <tr>
                      <td className="px-5 py-6 text-center text-ink-soft">No approved counselors on this campus.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
