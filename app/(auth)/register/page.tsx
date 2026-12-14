// File 57 — app/(auth)/register/page.tsx
// What it does: the register page (/register).

import Link from "next/link";
import { getTranslations } from "@/lib/messages";
import { GoogleButton } from "../google-button";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Create account" };

export default async function RegisterPage() {
  const t = await getTranslations("auth");
  return (
    <div>
      <h1 className="text-h1 font-bold text-ink">{t("registerTitle")}</h1>
      <div className="mt-6 space-y-5">
        <GoogleButton />
        <div className="flex items-center gap-3 text-secondary text-ink-soft">
          <span className="h-px flex-1 bg-line" />
          {t("or")}
          <span className="h-px flex-1 bg-line" />
        </div>
        <RegisterForm />
      </div>
      <p className="mt-8 text-secondary text-ink-soft">
        {t("haveAccount")}{" "}
        <Link href="/login" className="font-semibold text-green-ink underline-offset-4 hover:underline">
          {t("signIn")}
        </Link>
      </p>
    </div>
  );
}
