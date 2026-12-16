// The "traffic officer" page (/go).

import { redirect } from "next/navigation";
import { BLOCKED_STATUSES, ROLE_HOME } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";

export default async function Go() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status === "PENDING_VERIFICATION") redirect("/onboarding");
  if (BLOCKED_STATUSES.includes(user.status)) redirect(`/pending?status=${user.status}`);
  redirect(ROLE_HOME[user.role]);
}
