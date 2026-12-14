// File 39 — components/ui/field.tsx
// What it does: form pieces: Field (label + hint + error), Input, Select, FormError and FormNotice.

import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const control =
  "h-12 w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-4 text-body text-ink placeholder:text-ink-faint " +
  "transition-[border-color,box-shadow] duration-200 hover:border-ink-faint focus:border-marigold focus:outline-none focus-visible:outline-none! focus:ring-1 focus:ring-marigold " +
  "aria-invalid:border-signal aria-invalid:ring-signal/10 disabled:bg-surface-2";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(control, className)} {...props} />;
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(control, "pe-8", className)} {...props} />;
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: ReactNode;
  htmlFor: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-secondary font-semibold text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-secondary text-signal" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-secondary text-ink-soft">{hint}</p>
      ) : null}
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-[var(--radius-control)] border border-signal/30 bg-signal-soft px-4 py-3 text-secondary text-signal">
      {message}
    </p>
  );
}
