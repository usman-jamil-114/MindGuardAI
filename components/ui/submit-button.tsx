"use client";

// File 43 — components/ui/submit-button.tsx
// What it does: a form submit button that shows a spinner while the form is sending.

import { useFormStatus } from "react-dom";
import { Button, type ButtonProps } from "./button";

/** A submit button that shows the spinning circle while its parent <form> action is running. Works in server-rendered forms. */
export function SubmitButton({ disabled, ...props }: Omit<ButtonProps, "loading" | "type">) {
  const { pending } = useFormStatus();
  return <Button type="submit" loading={pending} disabled={disabled} {...props} />;
}
