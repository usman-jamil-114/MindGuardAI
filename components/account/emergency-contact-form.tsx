"use client";

// File 108 — components/account/emergency-contact-form.tsx
// What it does: the form to add, change or remove one emergency contact (name, relation, phone). Clear all fields and
// save to remove it.

import { Button } from "@/components/ui/button";
import { useState, useTransition } from "react";
import { saveEmergencyContact } from "@/lib/auth/profile-actions";

interface Contact {
  name: string;
  relation: string;
  phone: string;
}

const input = "h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-body text-ink focus:border-marigold focus:outline-none";

/** add, update or remove one emergency contact. Clear all three fields and save to remove it. */
export function EmergencyContactForm({ initial }: { initial: Contact }) {
  const [value, setValue] = useState<Contact>(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof Contact) => (e: React.ChangeEvent<HTMLInputElement>) => setValue((v) => ({ ...v, [k]: e.target.value }));

  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await saveEmergencyContact(value).catch(() => ({ ok: false, error: "Could not save. Try again." }));
          setMessage(res.ok ? "Saved." : (res.error ?? "Could not save."));
        });
      }}
    >
      <label className="text-secondary font-semibold text-ink-soft">
        Name
        <input className={`${input} mt-1 font-normal`} value={value.name} onChange={set("name")} maxLength={80} autoComplete="off" />
      </label>
      <label className="text-secondary font-semibold text-ink-soft">
        Relation (for example mother, friend)
        <input className={`${input} mt-1 font-normal`} value={value.relation} onChange={set("relation")} maxLength={40} autoComplete="off" />
      </label>
      <label className="text-secondary font-semibold text-ink-soft sm:col-span-2">
        Phone number
        <input className={`${input} mt-1 font-normal`} type="tel" value={value.phone} onChange={set("phone")} placeholder="+923001234567" autoComplete="off" />
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" loading={pending}>
          Save
        </Button>
        {message && (
          <p role="status" className="text-caption text-ink-soft">
            {message}
          </p>
        )}
      </div>
    </form>
  );
}
