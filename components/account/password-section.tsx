// The "Password" block of the Account page.

import { getTranslations } from "@/lib/messages";
import { prisma } from "@/lib/db";
import { PasswordForm } from "@/components/account/password-form";
import { Panel } from "@/components/ui/page-header";

export async function PasswordSection({ userId }: { userId: string }) {
  const credential = await prisma.account.findFirst({ where: { userId, providerId: "credential" }, select: { id: true } });
  if (!credential) return null;
  const t = await getTranslations("account");
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-body font-bold text-ink">{t("password")}</h2>
      <Panel>
        <PasswordForm />
      </Panel>
    </section>
  );
}
