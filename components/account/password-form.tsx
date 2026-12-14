"use client";

// File 110 — components/account/password-form.tsx
// What it does: the change-password form (email and password accounts only). Other devices are signed out after a
// change.

import { useState, useTransition } from "react";
import { useTranslations } from "@/lib/messages";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth/client";

/** change password while logged in (email + password accounts only). Other sessions are signed out. */
export function PasswordForm() {
  const t = useTranslations("account");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        const newPassword = String(fd.get("new"));
        if (newPassword.length < 8) return setError(t("errPasswordShort"));
        if (newPassword !== fd.get("confirm")) return setError(t("errPasswordMatch"));
        start(async () => {
          const r = await authClient.changePassword({
            currentPassword: String(fd.get("current")),
            newPassword,
            revokeOtherSessions: true,
          });
          if (r.error) setError(t("errPasswordWrong"));
          else {
            setError(null);
            form.reset();
            toast.success(t("passwordChanged"));
          }
        });
      }}
    >
      <Field label={t("currentPassword")} htmlFor="current">
        <PasswordInput id="current" name="current" autoComplete="current-password" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("newPassword")} htmlFor="new" hint={t("passwordHint")}>
          <PasswordInput id="new" name="new" autoComplete="new-password" required />
        </Field>
        <Field label={t("confirmPassword")} htmlFor="confirm">
          <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required />
        </Field>
      </div>
      <FormError message={error} />
      <Button type="submit" variant="secondary" loading={pending}>
        {t("changePassword")}
      </Button>
    </form>
  );
}
