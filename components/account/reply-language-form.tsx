"use client";

// File 113 — components/account/reply-language-form.tsx
// What it does: the choice of the language MindGuard replies in (English or Roman Urdu). It saves when you pick one; the
// screens stay in English.

import { LoaderCircle } from "lucide-react";
import { useState, useTransition } from "react";
import { setReplyLanguage } from "@/lib/auth/language-actions";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "EN", label: "English" },
  { value: "ROMAN_UR", label: "Roman Urdu" },
] as const;

/** Which language MindGuard replies in. It saves when you pick; the app screens stay in English. */
export function ReplyLanguageForm({ initial }: { initial: "EN" | "ROMAN_UR" }) {
  const [value, setValue] = useState<"EN" | "ROMAN_UR">(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function choose(next: "EN" | "ROMAN_UR") {
    if (next === value || pending) return;
    const previous = value;
    setValue(next);
    setMessage(null);
    start(async () => {
      const res = await setReplyLanguage(next).catch(() => ({ ok: false }));
      if (!res.ok) setValue(previous);
      setMessage(res.ok ? "Saved." : "Could not save. Try again.");
    });
  }

  return (
    <div>
      <div role="radiogroup" aria-label="Reply language" className="flex flex-wrap gap-2">
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            disabled={pending}
            onClick={() => choose(o.value)}
            className={cn(
              "inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] border px-4 text-secondary font-semibold transition-colors disabled:opacity-60",
              value === o.value ? "border-marigold bg-marigold-soft text-ink" : "border-line-strong bg-surface text-ink-soft hover:bg-surface-2",
            )}
          >
            {pending && value === o.value && <LoaderCircle size={16} aria-hidden className="animate-spin" />}
            {o.label}
          </button>
        ))}
      </div>
      {message && (
        <p role="status" className="mt-2 text-caption text-ink-soft">
          {message}
        </p>
      )}
    </div>
  );
}
