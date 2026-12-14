// File 77 — app/counselor/layout.tsx
// What it does: the counselor frame (sidebar): Dashboard, Cases (with the number of active cases) and the counselor's
// own settings. It also shows live case alerts. Only approved counselors can open it.

import type { ReactNode } from "react";
import { Inbox, LayoutDashboard, PhoneCall } from "lucide-react";
import { getTranslations } from "@/lib/messages";
import { prisma } from "@/lib/db";
import { LiveAlerts } from "@/components/counselor/live-alerts";
import { StaffShell } from "@/components/shell/staff-shell";
import { requireRole } from "@/lib/auth/session";

/** The counselor frame. */
export default async function CounselorLayout({ children }: { children: ReactNode }) {
  const user = await requireRole(["COUNSELOR"]);
  const t = await getTranslations("nav");
  const openCases = user.campusId ? await prisma.case.count({ where: { campusId: user.campusId, status: { in: ["OPEN", "ACKNOWLEDGED"] } } }) : 0;

  return (
    <StaffShell
      roleLabel="Counselor"
      user={user}
      groups={[
        {
          items: [
            { href: "/counselor", label: t("dashboard"), icon: <LayoutDashboard size={18} />, exact: true },
            { href: "/counselor/cases", label: t("cases"), icon: <Inbox size={18} />, count: openCases, urgent: true },
          ],
        },
        { label: "You", items: [{ href: "/counselor/settings", label: t("settings"), icon: <PhoneCall size={18} /> }] },
      ]}
    >
      <LiveAlerts />
      {children}
    </StaffShell>
  );
}
