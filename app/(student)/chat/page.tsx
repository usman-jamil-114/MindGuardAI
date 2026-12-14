// File 69 — app/(student)/chat/page.tsx
// What it does: the chat home (/chat): greeting and four starter buttons.

import Link from "next/link";
import { getTranslations } from "@/lib/messages";
import { LogoMark } from "@/components/brand/logo";
import { requireRole } from "@/lib/auth/session";

export const metadata = { title: "Chat" };

/** Chat home: start a conversation. Past conversations are listed only in the sidebar. */
export default async function ChatHome() {
  const user = await requireRole(["STUDENT"]);
  const t = await getTranslations("chat");
  const tc = await getTranslations("common");
  // Google names can come in capitals (DANISH): show "Danish".
  const word = user.name.trim().split(/\s+/)[0] ?? "";
  const first = word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  const starters = [t("starter1"), t("starter2"), t("starter3"), t("starter4")];

  return (
    <div className="flex flex-1 flex-col">
      <section className="flex flex-1 flex-col justify-center px-5 py-10">
        <div className="mx-auto w-full max-w-2xl">
          <span className="mg-rise relative grid h-16 w-16 place-items-center rounded-[22px] bg-marigold-soft ring-8 ring-marigold-soft/50">
            <LogoMark size={38} animate bare />
          </span>
          <h1 className="mt-6 text-display text-ink">{t("greeting", { name: first })}</h1>
          <p className="mt-3 max-w-[56ch] text-body leading-relaxed text-ink-soft">{t("lead")}</p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {starters.map((s) => (
              <li key={s}>
                {/* A starter opens a new conversation and sends this text as the first message. */}
                <Link
                  href={`/chat/new?q=${encodeURIComponent(s)}`}
                  className="block w-full rounded-[var(--radius-panel)] border border-line bg-surface px-5 py-4 text-start text-body font-medium text-ink transition-colors hover:border-marigold/60 hover:bg-surface-2"
                >
                  {s}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/chat/new" className="mt-4 inline-block text-body font-semibold text-marigold underline-offset-4 hover:underline">
            {t("newChat")}
          </Link>
          <p className="mt-10 text-secondary text-ink-soft">{tc("aiNotice")}</p>
        </div>
      </section>
    </div>
  );
}
