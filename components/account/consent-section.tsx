"use client";

// File 107 — components/account/consent-section.tsx
// What it does: the consent switches on the Account page. The student can withdraw or give back each consent;
// withdrawing a required one pauses the chat.

import { useTranslations } from "@/lib/messages";
import { useState, useTransition } from "react";
import { CONSENT_TYPES, CONSENTS, REQUIRED_CONSENTS, type ConsentType } from "@/lib/auth/consents";
import { setConsent } from "@/lib/auth/consent-actions";

/** the student withdraws or gives back each consent. */
export function ConsentSection({ initial }: { initial: Partial<Record<ConsentType, boolean>> }) {
  const t = useTranslations("account");
  const ta = useTranslations("auth");
  const [value, setValue] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const paused = !REQUIRED_CONSENTS.every((c) => value[c]);

  function change(type: ConsentType, granted: boolean) {
    setMessage(null);
    start(async () => {
      const res = await setConsent(type, granted).catch(() => ({ ok: false }));
      if (res.ok) {
        setValue((v) => ({ ...v, [type]: granted }));
        setMessage(t("consentSaved"));
      } else setMessage(t("consentFailed"));
    });
  }

  return (
    <div>
      <p className="mb-3 text-secondary text-ink-soft">{t("consentsLead")}</p>
      <fieldset className="space-y-2.5" disabled={pending}>
        <legend className="sr-only">{t("consentsTitle")}</legend>
        {CONSENT_TYPES.map((c) => (
          <label key={c} className="flex cursor-pointer gap-3 rounded-[var(--radius-control)] border border-line-strong bg-surface p-3.5 has-[:checked]:border-marigold has-[:checked]:bg-marigold-soft">
            <input type="checkbox" className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[var(--brand)]" checked={Boolean(value[c])} onChange={(e) => change(c, e.target.checked)} />
            <span className="text-body leading-snug text-ink">
              {ta(`consent${c}`)}
              {CONSENTS[c].required && <span className="ms-2 text-caption font-semibold text-ink-soft">{t("consentRequired")}</span>}
            </span>
          </label>
        ))}
      </fieldset>
      {paused && <p role="status" className="mt-3 rounded-[var(--radius-control)] border border-signal/20 bg-signal-soft px-3.5 py-2.5 text-secondary text-signal">{t("consentPausedNote")}</p>}
      {message && <p role="status" className="mt-2 text-caption text-ink-soft">{message}</p>}
    </div>
  );
}
