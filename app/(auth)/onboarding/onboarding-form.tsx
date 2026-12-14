"use client";

// File 64 — app/(auth)/onboarding/onboarding-form.tsx
// What it does: the onboarding form: role, study details and consents.

import { useKeepForm } from "@/lib/use-keep-form";
import { useTranslations } from "@/lib/messages";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { completeOnboarding, type OnboardingState } from "@/lib/auth/onboarding-actions";
import { ConsentList } from "../consent-list";

export function OnboardingForm({
  campus,
  defaultRole,
  parsed,
}: {
  campus: string | null;
  defaultRole: "STUDENT" | "COUNSELOR";
  parsed: {
    term: string;
    year: string;
    program: string;
    rollNo: string;
  } | null;
}) {
  const t = useTranslations("auth");
  const [role, setRole] = useState(defaultRole);
  const { state, pending, onSubmit } = useKeepForm<OnboardingState>(completeOnboarding, { ok: true });

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <FormError message={state.error} />
      <fieldset>
        <legend className="mb-2 text-secondary font-semibold">{t("roleQuestion")}</legend>
        <div className="grid grid-cols-2 gap-2.5">
          {(["STUDENT", "COUNSELOR"] as const).map((r) => (
            <label
              key={r}
              className="cursor-pointer rounded-[var(--radius-control)] border border-line-strong bg-surface transition-colors duration-300 p-3.5 hover:border-ink-faint has-[:checked]:border-marigold has-[:checked]:bg-marigold-soft has-[:checked]:ring-1 has-[:checked]:ring-marigold"
            >
              <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
              <span className="block font-semibold">{r === "STUDENT" ? t("roleStudent") : t("roleCounselor")}</span>
              <span className="mt-1 block text-secondary text-ink-soft">{r === "STUDENT" ? t("roleStudentHint") : t("roleCounselorHint")}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {campus && <p className="text-secondary text-ink">{campus}</p>}
      {role === "STUDENT" && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("term")} htmlFor="term">
              <select
                id="term"
                name="term"
                defaultValue={parsed?.term ?? ""}
                className="h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-surface transition-colors duration-300 focus:border-marigold focus:outline-none focus-visible:outline-none! focus:ring-1 focus:ring-marigold px-3"
              >
                <option value="">-</option>
                <option value="FA">Fall (FA)</option>
                <option value="SP">Spring (SP)</option>
              </select>
            </Field>
            <Field label={t("year")} htmlFor="year">
              <Input id="year" name="year" inputMode="numeric" defaultValue={parsed?.year} />
            </Field>
            <Field label={t("program")} htmlFor="program">
              <Input id="program" name="program" defaultValue={parsed?.program} />
            </Field>
            <Field label={t("rollNo")} htmlFor="rollNo">
              <Input id="rollNo" name="rollNo" inputMode="numeric" defaultValue={parsed?.rollNo} />
            </Field>
          </div>
          <div>
            <h2 className="text-lead font-bold">{t("consentTitle")}</h2>
            <p className="mb-3 text-secondary text-ink-soft">{t("consentLead")}</p>
            <ConsentList name="consents" />
          </div>
        </>
      )}
      <Button type="submit" block loading={pending}>
        {t("finish")}
      </Button>
    </form>
  );
}
