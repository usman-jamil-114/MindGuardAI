// File 55 — app/(auth)/login/page.tsx
// What it does: the login page (/login): shows notices (verified, password reset, Google errors) and the form.

import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "@/lib/messages";
import { googleErrorKey } from "@/lib/auth/google-error";
import { BLOCKED_STATUSES } from "@/lib/auth/roles";
import { GoogleButton } from "../google-button";
import { LoginForm } from "./login-form";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ verified?: string; reset?: string; error?: string; next?: string }> }) {
  const t = await getTranslations("auth");
  const sp = await searchParams;
  const error = typeof sp.error === "string" && sp.error ? sp.error : null;
  // A Google sign-in refused because of the account status goes to the same page as a password login.
  if (error && (BLOCKED_STATUSES as readonly string[]).includes(error)) redirect(`/pending?status=${error}`);
  const notice = sp.verified ? t("verified") : sp.reset ? t("resetDone") : null;
  return (
    <div>
      <h1 className="text-h1 font-bold text-ink">{t("loginTitle")}</h1>
      <p className="mt-2 text-body text-ink-soft">{t("loginLead")}</p>
      {notice && <p className="mt-5 rounded-[var(--radius-control)] border border-ok/20 bg-ok-soft px-3.5 py-2.5 text-secondary text-ok">{notice}</p>}
      {error && (
        <p role="alert" className="mt-5 rounded-[var(--radius-control)] border border-signal/20 bg-signal-soft px-3.5 py-2.5 text-secondary text-signal">
          {t(googleErrorKey(error))}
        </p>
      )}
      <div className="mt-6 space-y-5">
        <GoogleButton />
        <div className="flex items-center gap-3 text-secondary text-ink-soft">
          <span className="h-px flex-1 bg-line" />
          {t("or")}
          <span className="h-px flex-1 bg-line" />
        </div>
        <LoginForm next={sp.next} />
      </div>
      <p className="mt-8 text-secondary text-ink-soft">
        {t("noAccount")}{" "}
        <Link href="/register" className="font-semibold text-green-ink underline-offset-4 hover:underline">
          {t("createAccount")}
        </Link>
      </p>
    </div>
  );
}
