"use client";

// File 56 — app/(auth)/login/login-form.tsx
// What it does: the login form: email + password, sends unverified people to /verify and blocked people to /pending.
// Active people go straight to their home page; everyone else goes through /go, which decides where they belong.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "@/lib/messages";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth/client";
import { ROLE_HOME } from "@/lib/auth/roles";
import { runSafely } from "@/lib/run-safely";

const BLOCKED = ["PENDING_APPROVAL", "REJECTED", "DEACTIVATED", "ERASED"];

/** The email and password login form. */
export function LoginForm({ next }: { next?: string }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  /** Shows an error and re-enables the button. */
  function fail(message: string) {
    setBusy(false);
    setError(message);
  }

  /** Reads the form and starts the sign-in. */
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setError(null);
    await runSafely(() => signIn(email, password), fail);
  }

  /** Signs in, then sends the person to the right page. */
  async function signIn(email: string, password: string) {
    const { data, error: err } = await authClient.signIn.email({ email, password });
    if (err) {
      setBusy(false);
      const code = err.code ?? "";
      if (code === "EMAIL_NOT_VERIFIED") {
        await authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
        router.push(`/verify?email=${encodeURIComponent(email)}`);
        return;
      }
      if (BLOCKED.includes(code)) {
        router.push(`/pending?status=${code}`);
        return;
      }
      setError(err.status === 401 ? "That email and password don't match. Check them and try again." : err.message ?? "Login failed.");
      return;
    }
    // An active person goes straight home (skips the extra /go hop); anyone else is sorted by /go.
    const user = data?.user as { role?: keyof typeof ROLE_HOME; status?: string } | undefined;
    const home = user?.status === "ACTIVE" && user.role && ROLE_HOME[user.role] ? ROLE_HOME[user.role] : "/go";
    const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : home;
    router.push(safeNext);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormError message={error} />
      <Field label={t("email")} htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="fa23-bse-044@cuilahore.edu.pk" />
      </Field>
      <Field label={t("password")} htmlFor="password">
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </Field>
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-secondary text-green-ink underline-offset-4 hover:underline">
          {t("forgot")}
        </Link>
      </div>
      <Button type="submit" block loading={busy}>
        {t("signIn")}
      </Button>
    </form>
  );
}
