"use client";

// File 60 — app/(auth)/verify/verify-form.tsx
// What it does: the code form with a 60 second "send again" timer. A right code logs the person in at once.

import { useRouter } from "next/navigation";
import { useTranslations } from "@/lib/messages";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { authClient } from "@/lib/auth/client";
import { codeErrorMessage } from "@/lib/auth/code-error";
import { ROLE_HOME } from "@/lib/auth/roles";
import { runSafely } from "@/lib/run-safely";

const COOLDOWN = 60;
const BLOCKED = ["PENDING_APPROVAL", "REJECTED", "DEACTIVATED", "ERASED"];

/** FR01-08..10: 6-digit code, resend after 60 seconds. */
export function VerifyForm({ email }: { email: string }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(COOLDOWN);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  function fail(message: string) {
    setBusy(false);
    setError(message);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    await runSafely(checkCode, fail);
  }

  /** Checks the code. Right code: the person is logged in and sent home. A counselor still waiting for approval goes to /pending. */
  async function checkCode() {
    const { data, error: err } = await authClient.emailOtp.verifyEmail({ email, otp });
    setBusy(false);
    if (err) {
      const code = err.code ?? "";
      if (BLOCKED.includes(code)) {
        // The email is verified, but this account may not log in yet.
        router.push(`/pending?status=${code}`);
        return;
      }
      setError(codeErrorMessage(err));
      return;
    }
    const role = data?.user ? (data.user as { role?: keyof typeof ROLE_HOME }).role : undefined;
    if (!data?.token) {
      router.push("/login?verified=1"); // no session was created: fall back to the normal login
      return;
    }
    router.push(role && ROLE_HOME[role] ? ROLE_HOME[role] : "/go");
    router.refresh();
  }

  async function resend() {
    setError(null);
    await runSafely(sendCode, fail);
  }

  async function sendCode() {
    const { error: err } = await authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
    if (err) setError(err.message ?? "Could not send a new code.");
    setWait(COOLDOWN);
  }

  return (
    <form onSubmit={verify} className="space-y-4">
      <FormError message={error} />
      <Field label={t("code")} htmlFor="otp">
        <Input
          id="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          className="text-center text-h2 tracking-[0.5em] tabular-nums"
          required
        />
      </Field>
      <Button type="submit" block loading={busy} disabled={otp.length !== 6}>
        {t("verifyButton")}
      </Button>
      <p className="text-center text-secondary text-ink-soft">
        {wait > 0 ? (
          t("resendIn", { seconds: wait })
        ) : (
          <button type="button" onClick={resend} className="font-semibold text-green-ink underline-offset-4 hover:underline">
            {t("resend")}
          </button>
        )}
      </p>
    </form>
  );
}
