"use client";

// File 102 — components/chat/crisis-banner.tsx
// What it does: the red notice at the top of a chat while support is active (a MEDIUM or HIGH message in the last 7
// days, or an active case). It links to the Help page, shows the case status and the counselor who took the case, and
// can be closed.

import Link from "next/link";
import { useTranslations } from "@/lib/messages";
import { LifeBuoy, Mail, Phone, ShieldCheck, X } from "lucide-react";
import type { CaseCounselor, CaseState } from "@/lib/chat/queries";

/**
 * The notice shown while support is active: a link to the Help page, the case status, the counselor handling it, and who can see the conversation.
 */
export function CrisisBanner({
  caseState,
  counselor,
  onClose,
}: {
  caseState: CaseState;
  counselor: CaseCounselor | null;
  onClose: () => void;
}) {
  const t = useTranslations("chat");
  const handled = caseState === "ACKNOWLEDGED" && counselor;
  return (
    <div role="region" aria-label={t("bannerTitle")} className="relative mx-4 mt-3 rounded-[var(--radius-panel)] border border-signal/40 bg-signal-soft px-5 py-4">
      <button
        type="button"
        onClick={onClose}
        aria-label="Close this notice"
        className="absolute end-2 top-2 grid h-9 w-9 cursor-pointer place-items-center rounded-full text-ink-soft transition-colors hover:bg-white/60 hover:text-ink"
      >
        <X size={18} aria-hidden />
      </button>
      <div className="mx-auto max-w-5xl pe-8">
        <p className="text-secondary font-bold text-signal">{t("bannerTitle")}</p>

        {handled ? (
          <div className="mt-2">
            <p className="flex items-center gap-1.5 text-secondary font-semibold text-ink">
              <ShieldCheck size={16} className="shrink-0 text-green-ink" aria-hidden />
              {t("caseAckNamed", { name: counselor.name })}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {counselor.phone && (
                <a href={`tel:${counselor.phone}`} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-signal px-3.5 text-secondary font-bold text-white transition-colors hover:bg-signal/90">
                  <Phone size={14} aria-hidden />
                  {counselor.phone}
                </a>
              )}
              <a href={`mailto:${counselor.email}`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-signal/40 bg-white px-3.5 text-secondary font-semibold text-ink transition-colors hover:bg-white/70">
                <Mail size={14} aria-hidden />
                {counselor.email}
              </a>
              {!counselor.phone && <span className="text-caption text-ink-soft">{t("counselorNoPhone")}</span>}
            </div>
          </div>
        ) : (
          <div className="mt-2">
            {caseState !== "NONE" && (
              <p className="flex items-center gap-1.5 text-secondary font-semibold text-ink">
                <ShieldCheck size={16} className="shrink-0 text-green-ink" aria-hidden />
                {t("caseOpen")}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-secondary text-ink">{t("bannerBody")}</span>
              <Link href="/help" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-signal/40 bg-white px-3.5 text-secondary font-semibold text-signal transition-colors hover:bg-white/70">
                <LifeBuoy size={14} aria-hidden />
                {t("getHelpNow")}
              </Link>
            </div>
          </div>
        )}

        <p className="mt-2 text-caption text-ink-soft">{t("whoCanSee")}</p>
      </div>
    </div>
  );
}
