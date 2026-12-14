"use client";

// File 54 — app/(auth)/consent-list.tsx
// What it does: the list of consent check boxes (three required, one optional) shared by register and onboarding.

import { useTranslations } from "@/lib/messages";
import { CONSENT_TYPES, CONSENTS, type ConsentType } from "@/lib/auth/consents";

export function ConsentList({ value, onChange, name }: { value?: ConsentType[]; onChange?: (v: ConsentType[]) => void; name?: string }) {
  const t = useTranslations("auth");
  return (
    <fieldset className="space-y-2.5">
      <legend className="sr-only">{t("consentTitle")}</legend>
      {CONSENT_TYPES.map((c) => (
        <label key={c} className="flex cursor-pointer gap-3 rounded-[var(--radius-control)] border border-line-strong bg-surface transition-colors duration-300 p-3.5 hover:border-ink-faint has-[:checked]:border-marigold has-[:checked]:bg-marigold-soft">
          <input
            type="checkbox"
            name={name}
            value={c}
            className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[var(--brand)]"
            checked={value ? value.includes(c) : undefined}
            onChange={onChange && value ? (e) => onChange(e.target.checked ? [...value, c] : value.filter((x) => x !== c)) : undefined}
          />
          <span className="text-body leading-snug text-ink">
            {t(`consent${c}`)}
            {CONSENTS[c].required && <span className="ms-1 text-signal" aria-label="required">*</span>}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
