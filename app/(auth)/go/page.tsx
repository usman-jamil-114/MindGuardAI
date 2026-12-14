// File 65 — app/(auth)/go/page.tsx
// What it does: the "traffic officer" page (/go). After every login it sends the person to the right place for their
// status and role: onboarding, the waiting page, or their own home page.

import { redirect } from "next/navigation";
import { BLOCKED_STATUSES, ROLE_HOME } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";

/** Shows nothing; it only redirects. */
export default async function Go() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status === "PENDING_VERIFICATION") redirect("/onboarding");
  if (BLOCKED_STATUSES.includes(user.status)) redirect(`/pending?status=${user.status}`);
  redirect(ROLE_HOME[user.role]);
}
