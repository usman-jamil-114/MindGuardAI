"use client";

// File 112 — components/account/phone-form.tsx
// What it does: the form for the student's own phone number (optional). A counselor sees it only while a case is open
// for the student.

import { Button } from "@/components/ui/button";
import { useState, useTransition } from "react";
import { savePhone } from "@/lib/auth/profile-actions";

/** The student's own phone number, optional. Leave it empty and save to remove it. */
export function PhoneForm({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await savePhone(value).catch(() => ({ ok: false, error: "Could not save. Try again." }));
          setMessage(res.ok ? "Saved." : (res.error ?? "Could not save."));
        });
      }}
    >
      <label className="sr-only" htmlFor="student-phone">
        Phone number
      </label>
      <input
        id="student-phone"
        type="tel"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="+923001234567"
        className="h-11 min-w-0 flex-1 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-body text-ink focus:border-marigold focus:outline-none"
      />
      <Button type="submit" loading={pending}>
        Save
      </Button>
      {message && (
        <p role="status" className="w-full text-caption text-ink-soft">
          {message}
        </p>
      )}
    </form>
  );
}
