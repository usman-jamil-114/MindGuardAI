// The form used on admin pages: shows an error under the form, a toast when saved, and can clear itself or go to another page.

"use client";


import { useKeepForm } from "@/lib/use-keep-form";
import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { AdminState } from "@/lib/admin/prompt-actions";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";

export function ActionForm({
  action,
  children,
  submit,
  reset = false,
  after,
  className = "space-y-4",
}: {
  action: (prev: AdminState, fd: FormData) => Promise<AdminState>;
  children: ReactNode;
  submit: string;
  reset?: boolean;
  after?: string;
  className?: string;
}) {
  const { state, pending, onSubmit } = useKeepForm(action, { ok: true });
  const ref = useRef<HTMLFormElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (!state.saved) return;
    toast.success("Saved");
    if (reset) ref.current?.reset();
    if (after) router.replace(after);
  }, [state.saved, reset, after, router]);
  return (
    <form ref={ref} onSubmit={onSubmit} className={className}>
      {children}
      <FormError message={state.ok ? null : state.error} />
      <Button type="submit" loading={pending}>
        {submit}
      </Button>
    </form>
  );
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3.5 py-2.5 text-body text-ink focus:border-marigold focus:outline-none focus-visible:outline-none! focus:ring-1 focus:ring-marigold ${props.className ?? ""}`}
    />
  );
}
