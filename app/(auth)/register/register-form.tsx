"use client";

// File 58 — app/(auth)/register/register-form.tsx
// What it does: the 3-step register wizard: account, study details, consents.

import { useRouter } from "next/navigation";
import { useTranslations } from "@/lib/messages";
import { useState } from "react";
import { REQUIRED_CONSENTS, type ConsentType } from "@/lib/auth/consents";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { previewEmail, registerAction } from "@/lib/auth/register-actions";
import { runSafely } from "@/lib/run-safely";
import { cn } from "@/lib/utils";
import { ConsentList } from "../consent-list";

type Role = "STUDENT" | "COUNSELOR";
type Step = "account" | "details" | "consent";

interface Details {
  term: "FA" | "SP" | "";
  year: string;
  program: string;
  rollNo: string;
}

/** The same rules the server applies to the study details, checked early so the student is told before the last step. */
function detailsProblem(d: { term: string; year: string; program: string; rollNo: string }): string | null {
  if (d.term !== "FA" && d.term !== "SP") return "Choose your intake term.";
  const year = Number(d.year);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return "Enter a valid intake year, for example 2023.";
  if (!/^[A-Za-z]{2,6}$/.test(d.program.trim())) return "Program must be 2 to 6 letters, for example BSE.";
  if (!/^\d{3,4}$/.test(d.rollNo.trim())) return "Roll number must be 3 or 4 digits, for example 044.";
  return null;
}

/** FR01: role → account → (students) review parsed details → consents → create. */
export function RegisterForm() {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const router = useRouter();

  const [step, setStep] = useState<Step>("account");
  const [role, setRole] = useState<Role>("STUDENT");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [campus, setCampus] = useState<string | null>(null);
  const [details, setDetails] = useState<Details>({ term: "", year: "", program: "", rollNo: "" });
  const [consents, setConsents] = useState<ConsentType[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const steps: Step[] = role === "STUDENT" ? ["account", "details", "consent"] : ["account"];

  /** The message sits at the top, which a phone may have scrolled past. */
  function fail(message: string) {
    setBusy(false);
    setError(message);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit() {
    setBusy(true);
    setError(null);
    const res = await registerAction({
      role,
      name,
      email,
      password,
      ...(role === "STUDENT"
        ? { term: details.term || undefined, year: details.year || undefined, program: details.program || undefined, rollNo: details.rollNo || undefined, consents }
        : { consents: [] }),
    });
    setBusy(false);
    if (!res.ok) {
      fail(res.error ?? "Registration failed.");
      setFieldErrors(res.fieldErrors ?? {});
      if (res.fieldErrors && ["name", "email", "password"].some((f) => res.fieldErrors?.[f])) setStep("account");
      return;
    }
    router.push(`/verify?email=${encodeURIComponent(res.email ?? email)}`);
  }

  async function nextFromAccount(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setBusy(true);
    await runSafely(checkEmail, fail);
  }

  async function checkEmail() {
    const preview = await previewEmail(email);
    setBusy(false);
    if (!preview.allowed) {
      setFieldErrors({ email: "Use your university email address." });
      return;
    }
    setCampus(preview.campus);
    if (role === "COUNSELOR") return submit();
    if (preview.parsed) {
      setDetails({
        term: preview.parsed.term,
        year: String(preview.parsed.year),
        program: preview.parsed.program,
        rollNo: preview.parsed.rollNo,
      });
    }
    setStep("details");
  }

  const stepIndex = steps.indexOf(step);

  return (
    <div className="space-y-5">
      {steps.length > 1 && (
        <ol className="flex gap-1.5" aria-label="Progress">
          {steps.map((s, i) => (
            <li key={s} className={cn("h-1.5 flex-1 rounded-full", i <= stepIndex ? "bg-brand" : "bg-line")}>
              <span className="sr-only">{`Step ${i + 1} of ${steps.length}`}</span>
            </li>
          ))}
        </ol>
      )}
      <FormError message={error} />

      {step === "account" && (
        <form onSubmit={nextFromAccount} className="space-y-4" noValidate>
          <fieldset>
            <legend className="mb-2 text-secondary font-semibold text-ink">{t("roleQuestion")}</legend>
            <div className="grid grid-cols-2 gap-2.5">
              {(["STUDENT", "COUNSELOR"] as const).map((r) => (
                <label
                  key={r}
                  className="cursor-pointer rounded-[var(--radius-control)] border border-line-strong bg-surface transition-colors duration-300 p-3.5 transition-colors hover:border-ink-faint has-[:checked]:border-marigold has-[:checked]:bg-marigold-soft has-[:checked]:ring-1 has-[:checked]:ring-marigold"
                >
                  <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
                  <span className="block font-semibold text-ink">{r === "STUDENT" ? t("roleStudent") : t("roleCounselor")}</span>
                  <span className="mt-1 block text-secondary leading-snug text-ink-soft">{r === "STUDENT" ? t("roleStudentHint") : t("roleCounselorHint")}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <Field label={t("fullName")} htmlFor="name" error={fieldErrors.name}>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
          </Field>
          <Field label={t("email")} htmlFor="email" error={fieldErrors.email}>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder={role === "STUDENT" ? "fa23-bse-044@cuilahore.edu.pk" : "name@cuilahore.edu.pk"}
              aria-invalid={!!fieldErrors.email}
              required
            />
          </Field>
          <Field label={t("password")} htmlFor="password" hint={t("passwordHint")} error={fieldErrors.password}>
            <PasswordInput id="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
          </Field>
          <Button type="submit" block loading={busy} disabled={!name || !email || password.length < 8}>
            {role === "COUNSELOR" ? t("createButton") : tc("continue")}
          </Button>
        </form>
      )}

      {step === "details" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const problem = detailsProblem(details);
            if (problem) return setError(problem);
            setError(null);
            setStep("consent");
          }}
          className="space-y-4"
        >
          <div>
            <h2 className="text-lead font-bold text-ink">{t("detailsTitle")}</h2>
            <p className="text-secondary text-ink-soft">{t("detailsLead")}</p>
            {campus && <p className="mt-3 inline-flex rounded-full bg-green-soft px-3 py-1 text-secondary font-semibold text-green-ink">{campus}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("term")} htmlFor="term">
              <select
                id="term"
                value={details.term}
                onChange={(e) => setDetails({ ...details, term: e.target.value as Details["term"] })}
                className="h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-surface transition-colors duration-300 focus:border-marigold focus:outline-none focus-visible:outline-none! focus:ring-1 focus:ring-marigold px-3 text-body"
              >
                <option value="">-</option>
                <option value="FA">Fall (FA)</option>
                <option value="SP">Spring (SP)</option>
              </select>
            </Field>
            <Field label={t("year")} htmlFor="year">
              <Input id="year" inputMode="numeric" value={details.year} onChange={(e) => setDetails({ ...details, year: e.target.value })} />
            </Field>
            <Field label={t("program")} htmlFor="program">
              <Input id="program" value={details.program} onChange={(e) => setDetails({ ...details, program: e.target.value.toUpperCase() })} />
            </Field>
            <Field label={t("rollNo")} htmlFor="rollNo">
              <Input id="rollNo" inputMode="numeric" value={details.rollNo} onChange={(e) => setDetails({ ...details, rollNo: e.target.value })} />
            </Field>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={() => setStep("account")}>
              {tc("back")}
            </Button>
            <Button type="submit" className="flex-1">
              {tc("continue")}
            </Button>
          </div>
        </form>
      )}

      {step === "consent" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSafely(submit, fail);
          }}
          className="space-y-4"
        >
          <div>
            <h2 className="text-lead font-bold text-ink">{t("consentTitle")}</h2>
            <p className="text-secondary text-ink-soft">{t("consentLead")}</p>
          </div>
          <ConsentList value={consents} onChange={setConsents} />
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={() => setStep("details")}>
              {tc("back")}
            </Button>
            <Button type="submit" className="flex-1" loading={busy} disabled={!REQUIRED_CONSENTS.every((c) => consents.includes(c))}>
              {t("createButton")}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
