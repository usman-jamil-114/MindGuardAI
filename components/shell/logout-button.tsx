"use client";

// File 45 — components/shell/logout-button.tsx
// What it does: the log-out button: ends the session and goes to the login page.

import { LoaderCircle, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "@/lib/messages";
import { useTransition } from "react";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

export function LogoutButton({ compact = false }: { compact?: boolean }) {
  const t = useTranslations("common");
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      title={t("logOut")}
      aria-label={t("logOut")}
      onClick={() =>
        start(async () => {
          await authClient.signOut();
          router.push("/login"); // FR22-02
          router.refresh();
        })
      }
      className={cn(
        "inline-flex items-center gap-2 rounded-full text-secondary font-medium text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink",
        compact ? "h-9 w-9 justify-center" : "h-9 px-3",
      )}
    >
      {pending ? <LoaderCircle size={16} aria-hidden className="animate-spin" /> : <LogOut size={16} aria-hidden />}
      {!compact && t("logOut")}
    </button>
  );
}
