// File 38 — components/ui/button.tsx
// What it does: the Button component (primary, secondary, ghost; sizes; loading state).

import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold tracking-[-0.005em] " +
    "transition-[transform,box-shadow,background-color,color,border-color,filter] duration-300 ease-[cubic-bezier(0.22,0.7,0.18,1)] " +
    "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        primary:
          "bg-[linear-gradient(180deg,var(--brand-2)_0%,var(--brand)_100%)] text-brand-ink " +
          "shadow-[inset_0_1px_0_rgb(255_255_255/0.28),0_1px_2px_rgb(79_52_34/0.12),0_8px_20px_-8px_var(--brand-glow)] " +
          "hover:-translate-y-px hover:brightness-[1.06] hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.32),0_2px_4px_rgb(79_52_34/0.12),0_14px_28px_-10px_var(--brand-glow)]",
        calm:
          "bg-[linear-gradient(180deg,var(--green)_0%,var(--green-2)_100%)] text-white " +
          "shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_1px_2px_rgb(79_52_34/0.12),0_8px_20px_-8px_rgb(125_148_77/0.55)] " +
          "hover:-translate-y-px hover:brightness-[1.05]",
        secondary:
          "border border-white/70 bg-white/60 text-ink backdrop-blur-md shadow-[inset_0_1px_0_rgb(255_255_255/0.9),0_1px_2px_rgb(79_52_34/0.06),0_6px_16px_-10px_rgb(79_52_34/0.2)] " +
          "hover:-translate-y-px hover:bg-white/85",
        ghost: "text-ink-soft hover:bg-white/60 hover:text-ink",
        danger:
          "bg-[linear-gradient(180deg,#d95a47_0%,var(--signal)_100%)] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_8px_20px_-8px_rgb(192_58_43/0.45)] hover:-translate-y-px hover:brightness-105",
        link: "h-auto px-0 text-brand underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-4 text-secondary",
        md: "h-11 px-5.5 text-body",
        lg: "h-13 px-7 text-body",
      },
      block: { true: "w-full" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants> & { loading?: boolean };

/** `loading` shows a spinning circle before the label and blocks clicks, at full strength (not dimmed like a plain disabled button). */
export function Button({ className, variant, size, block, loading = false, disabled, children, ...props }: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ variant, size, block }), loading && "disabled:opacity-100", className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <LoaderCircle size={18} aria-hidden className="shrink-0 animate-spin" />}
      {children}
    </button>
  );
}
