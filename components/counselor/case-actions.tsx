"use client";

// File 115 — components/counselor/case-actions.tsx
// What it does: the buttons on a case: Acknowledge, and Resolve / False positive with an outcome note. Hidden when the
// case is already closed.

import { useKeepForm } from "@/lib/use-keep-form";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { acknowledgeCase, closeCase, type ActionState } from "@/lib/counselor/actions";

/** The actions of one case. */
export function CaseActions({ caseId, status }: { caseId: string; status: string }) {
  const [pending, start] = useTransition();
  const [ackError, setAckError] = useState<string | null>(null);
  // Which of the two close buttons was pressed, so only that one shows the spinner.
  const [clicked, setClicked] = useState<"resolved" | "false_positive" | null>(null);
  const {
    state,
    pending: closing,
    onSubmit,
  } = useKeepForm<ActionState>(
    async (prev, fd) => {
      const r = await closeCase(prev, fd);
      if (r.ok) toast.success(fd.get("outcome") === "false_positive" ? "Marked as false positive" : "Case resolved");
      return r;
    },
    { ok: true },
  );

  if (status !== "OPEN" && status !== "ACKNOWLEDGED") return null;

  return (
    <div className="space-y-4">
      {status === "OPEN" && (
        <div>
          <Button
            block
            loading={pending}
            onClick={() =>
              start(async () => {
                const r = await acknowledgeCase(caseId);
                if (!r.ok) setAckError(r.error ?? "Could not acknowledge.");
                else toast.success("Case acknowledged. The student can see a counselor is looking after them.");
              })
            }
          >
            Acknowledge, I&apos;m handling this
          </Button>
          <FormError message={ackError} />
          <p className="mt-2 text-caption text-ink-soft">Contact the student outside MindGuard, by phone or in person.</p>
        </div>
      )}
      <form onSubmit={onSubmit} className="space-y-2.5 border-t border-line pt-4">
        <input type="hidden" name="caseId" value={caseId} />
        <label htmlFor="note" className="block text-secondary font-semibold text-ink">
          Outcome note
        </label>
        <textarea
          id="note"
          name="note"
          rows={3}
          placeholder="What happened, what support was arranged"
          className="w-full rounded-[var(--radius-control)] border border-line-strong bg-surface transition-colors duration-300 px-3 py-2 text-secondary focus:border-marigold focus:outline-none focus-visible:outline-none! focus:ring-1 focus:ring-marigold"
        />
        <FormError message={state.ok ? null : state.error} />
        <div className="flex gap-2">
          <Button name="outcome" value="resolved" variant="secondary" size="sm" loading={closing && clicked === "resolved"} disabled={closing} onClick={() => setClicked("resolved")} className="flex-1">
            Resolve case
          </Button>
          <Button name="outcome" value="false_positive" variant="ghost" size="sm" loading={closing && clicked === "false_positive"} disabled={closing} onClick={() => setClicked("false_positive")}>
            False positive
          </Button>
        </div>
      </form>
    </div>
  );
}
