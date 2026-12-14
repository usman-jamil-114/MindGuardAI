// File 74 — app/admin/layout.tsx
// What it does: the admin console frame (sidebar): Overview, People (Approvals, On-call), Content (Helplines, Prompts)
// and Account. Only admins can open it. No admin screen ever loads conversation text.

import type { ReactNode } from "react";
import { FileCode2, Gauge, KeyRound, LifeBuoy, PhoneCall, UserCheck } from "lucide-react";
import { getTranslations } from "@/lib/messages";
import { prisma } from "@/lib/db";
import { StaffShell } from "@/components/shell/staff-shell";
import { requireRole } from "@/lib/auth/session";

/** Admin console. No admin screen ever loads conversation text . */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireRole(["ADMIN"]);
  const t = await getTranslations("nav");
  const pending = await prisma.user.count({ where: { role: "COUNSELOR", status: "PENDING_APPROVAL" } });
  return (
    <StaffShell
      roleLabel="Admin console"
      user={user}
      groups={[
        { items: [{ href: "/admin", label: t("overview"), icon: <Gauge size={18} />, exact: true }] },
        {
          label: "People",
          items: [
            { href: "/admin/approvals", label: t("approvals"), icon: <UserCheck size={18} />, count: pending },
            { href: "/admin/on-call", label: t("onCall"), icon: <PhoneCall size={18} /> },
          ],
        },
        {
          label: "Content",
          items: [
            { href: "/admin/helplines", label: "Helplines", icon: <LifeBuoy size={18} /> },
            { href: "/admin/prompts", label: t("prompts"), icon: <FileCode2 size={18} /> },
          ],
        },
        { items: [{ href: "/admin/account", label: t("account"), icon: <KeyRound size={18} /> }] },
      ]}
    >
      {children}
    </StaffShell>
  );
}
