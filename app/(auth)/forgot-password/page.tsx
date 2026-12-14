// File 61 — app/(auth)/forgot-password/page.tsx
// What it does: the forgot-password page (/forgot-password).

import { getTranslations } from "@/lib/messages";
import { ForgotForm } from "./forgot-form";

export const metadata = { title: "Reset password" };

export default async function ForgotPage() {
  const t = await getTranslations("auth");
  return (
    <div>
      <h1 className="text-h1 font-bold text-ink">{t("forgotTitle")}</h1>
      <p className="mt-2 text-body text-ink-soft">{t("forgotLead")}</p>
      <div className="mt-6">
        <ForgotForm />
      </div>
    </div>
  );
}
