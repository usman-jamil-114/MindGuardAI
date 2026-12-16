// A form submit button that shows a spinner while the form is sending.

"use client";


import { useFormStatus } from "react-dom";
import { Button, type ButtonProps } from "./button";

export function SubmitButton({ disabled, ...props }: Omit<ButtonProps, "loading" | "type">) {
  const { pending } = useFormStatus();
  return <Button type="submit" loading={pending} disabled={disabled} {...props} />;
}
