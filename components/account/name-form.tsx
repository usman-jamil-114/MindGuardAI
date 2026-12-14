"use client";

// File 109 — components/account/name-form.tsx
// What it does: the form to change the student's name. The chat greets the student by its first word.

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { saveName } from "@/lib/auth/profile-actions";

/** The student's name. The chat greets them by its first word. */
export function NameForm({ initial }: { initial: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await saveName(value).catch(() => ({ ok: false, error: "Could not save. Try again." }));
          setMessage(res.ok ? "Saved." : (res.error ?? "Could not save."));
          if (res.ok) router.refresh();
        });
      }}
    >
      <label className="sr-only" htmlFor="student-name">
        Your name
      </label>
      <input
        id="student-name"
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        maxLength={80}
        autoComplete="name"
        placeholder="Your name"
        className="h-11 min-w-0 flex-1 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-body text-ink focus:border-marigold focus:outline-none"
      />
      <Button type="submit" loading={pending} disabled={!value.trim()}>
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
