// The admin's account page: change password.

import { PasswordSection } from "@/components/account/password-section";
import { PageHeader } from "@/components/ui/page-header";
import { requireRole } from "@/lib/auth/session";

export const metadata = { title: "Account" };
export const dynamic = "force-dynamic";

export default async function AdminAccountPage() {
  const user = await requireRole(["ADMIN"]);
  return (
    <div className="max-w-2xl">
      <PageHeader title="Account" description={user.email} />
      <PasswordSection userId={user.id} />
    </div>
  );
}
