// File 121 — app/counselor/settings/page.tsx
// What it does: the counselor's settings page: alert phone, on-call switch and change password.

import { prisma } from "@/lib/db";
import { PasswordSection } from "@/components/account/password-section";
import { OnCallForm } from "@/components/counselor/on-call-form";
import { PageHeader, Panel } from "@/components/ui/page-header";
import { requireCounselor } from "@/lib/counselor/queries";

export const metadata = { title: "On-call settings" };
export const dynamic = "force-dynamic";

/** The counselor's phone number and on-call switch. */
export default async function SettingsPage() {
  const me = await requireCounselor();
  const p = await prisma.counselorProfile.findUnique({ where: { userId: me.id }, select: { phone: true, isOnCall: true } });
  return (
    <div className="max-w-2xl">
      <PageHeader title="On-call settings" description="While you are on call, high-risk cases on your campus alert you straight away." />
      <Panel>
        <OnCallForm phone={p?.phone ?? ""} onCall={!!p?.isOnCall} />
      </Panel>
      <PasswordSection userId={me.id} />
    </div>
  );
}
