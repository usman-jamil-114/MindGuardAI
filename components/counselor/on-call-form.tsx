"use client";

// File 117 — components/counselor/on-call-form.tsx
// What it does: the counselor's own form: alert phone number and the "I am on call" switch.

import { useKeepForm } from "@/lib/use-keep-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { updateOnCall, type ActionState } from "@/lib/counselor/actions";

/** The on-call form. */
export function OnCallForm({ phone, onCall }: { phone: string; onCall: boolean }) {
  const { state, pending, onSubmit } = useKeepForm<ActionState>(
    async (prev, fd) => {
      const r = await updateOnCall(prev, fd);
      if (r.ok) toast.success(fd.get("onCall") === "on" ? "You are on call" : "Saved");
      return r;
    },
    { ok: true },
  );
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Field label="Alert phone number" htmlFor="phone" hint="Required to go on call.">
        <Input id="phone" name="phone" defaultValue={phone} inputMode="tel" placeholder="+923498789189" />
      </Field>
      <label className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-control)] border border-line-strong bg-surface transition-colors duration-300 p-4 has-[:checked]:border-ok has-[:checked]:bg-ok-soft">
        <input type="checkbox" name="onCall" defaultChecked={onCall} className="mt-0.5 h-[18px] w-[18px] accent-[var(--ok)]" />
        <span>
          <span className="block font-semibold text-ink">I am on call</span>
          <span className="block text-secondary text-ink-soft">High-risk alerts for your campus come to you in the app and by email.</span>
        </span>
      </label>
      <FormError message={state.ok ? null : state.error} />
      <Button type="submit" loading={pending}>
        Save
      </Button>
    </form>
  );
}
