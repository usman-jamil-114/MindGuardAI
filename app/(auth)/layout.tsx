// File 52 — app/(auth)/layout.tsx
// What it does: the frame of every sign-in page: header, the form column and the "what happens to what you write"
// panel.

import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { getTranslations } from "@/lib/messages";
import { LogoMark } from "@/components/brand/logo";
import { SiteHeader } from "@/components/shell/site-header";

/** Auth pages: the form, and beside it the privacy promise a student needs before signing up. */
export default async function AuthLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("authPanel");
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-5 py-10 lg:grid-cols-[minmax(0,440px)_1fr] lg:gap-20 lg:py-16">
        <div className="w-full self-start rounded-[var(--radius-panel)] border border-line bg-surface p-6 sm:p-9">{children}</div>
        <aside className="relative hidden self-start overflow-hidden rounded-[var(--radius-panel)] border border-line bg-surface p-10 lg:block">
          <span aria-hidden className="pointer-events-none absolute -end-16 -top-16 h-64 w-64 rounded-full bg-green-soft" />
          <span aria-hidden className="pointer-events-none absolute -bottom-24 -start-10 h-72 w-72 rounded-full bg-green-soft [animation-delay:-4s]" />
          <span className="relative grid h-16 w-16 place-items-center rounded-[var(--radius-panel)] bg-surface">
            <LogoMark size={40} animate bare />
          </span>
          <h2 className="relative mt-7 text-h2 text-ink">{t("title")}</h2>
          <ul className="relative mt-6 space-y-4">
            {[t("point1"), t("point2"), t("point3")].map((p) => (
              <li key={p} className="flex gap-3 text-body leading-relaxed text-ink-soft">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white text-brand shadow-sm">
                  <Check size={14} aria-hidden />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </aside>
      </main>
    </div>
  );
}
