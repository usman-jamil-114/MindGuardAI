// File 59 — app/(auth)/verify/page.tsx
// What it does: the page (/verify) where the 6-digit email code is entered.

import { redirect } from "next/navigation";
import { getTranslations } from "@/lib/messages";
import { VerifyForm } from "./verify-form";

export const metadata = { title: "Verify email" };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  if (!email) redirect("/register");
  const t = await getTranslations("auth");
  return (
    <div>
      <h1 className="text-h1 font-bold text-ink">{t("verifyTitle")}</h1>
      <p className="mt-2 text-body text-ink-soft">{t("verifyLead", { email })}</p>
      <div className="mt-6">
        <VerifyForm email={email} />
      </div>
    </div>
  );
}
