"use client";

// File 42 — components/ui/password-input.tsx
// What it does: a password box with a show/hide eye button.

import { Eye, EyeOff } from "lucide-react";
import { useTranslations } from "@/lib/messages";
import { useState, type InputHTMLAttributes } from "react";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/utils";

/** A password field with an eye button to show or hide what was typed. */
export function PasswordInput({ className, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const t = useTranslations("common");
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className={cn("pe-12", className)} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t("hidePassword") : t("showPassword")}
        aria-pressed={visible}
        className="absolute end-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-marigold"
      >
        {/* The icon shows the current state: open eye = text is readable, crossed-out eye = hidden. */}
        {visible ? <Eye size={18} aria-hidden /> : <EyeOff size={18} aria-hidden />}
      </button>
    </div>
  );
}
