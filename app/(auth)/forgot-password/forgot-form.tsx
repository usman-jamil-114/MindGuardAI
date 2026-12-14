"use client";

// File 62 — app/(auth)/forgot-password/forgot-form.tsx
// What it does: the two-step form: ask for a code, then set a new password.

import { useRouter } from "next/navigation";
import { useTranslations } from "@/lib/messages";
import { useState } from "react";
import { passwordProblem } from "@/lib/auth/password-rule";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth/client";
import { codeErrorMessage } from "@/lib/auth/code-error";
import { runSafely } from "@/lib/run-safely";

/** FR03-01: reset by a 6-digit code sent to the registered email. */
export function ForgotForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function fail(message: string) {
    setBusy(false);
    setError(message);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    await runSafely(requestCode, fail);
  }

  async function requestCode() {
    const { error: err } = await authClient.emailOtp.requestPasswordReset({ email: email.trim().toLowerCase() });
    if (err) return fail(codeErrorMessage(err));
    setBusy(false);
    setSent(true); // Same message whether or not the email exists.
  }

  async function reset(e: React.FormEvent) {
    e.preventDefault();
    const problem = passwordProblem(password);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    await runSafely(changePassword, fail);
  }

  async function changePassword() {
    const { error: err } = await authClient.emailOtp.resetPassword({ email: email.trim().toLowerCase(), otp, password });
    setBusy(false);
    if (err) return setError(codeErrorMessage(err));
    router.push("/login?reset=1");
  }

  if (!sent) {
    return (
      <form onSubmit={send} className="space-y-4">
        <FormError message={error} />
        <Field label={t("email")} htmlFor="email">
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </Field>
        <Button type="submit" block loading={busy} disabled={!email}>
          {t("sendCode")}
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={reset} className="space-y-4">
      <p className="text-secondary text-ink-soft">If {email} has an account, a code is on its way.</p>
      <FormError message={error} />
      <Field label={t("code")} htmlFor="otp">
        <Input id="otp" inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} required />
      </Field>
      <Field label={t("newPassword")} htmlFor="password" hint={t("passwordHint")}>
        <PasswordInput id="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
      </Field>
      <Button type="submit" block loading={busy} disabled={otp.length !== 6}>
        {t("resetButton")}
      </Button>
    </form>
  );
}
