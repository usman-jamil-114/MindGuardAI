// File 66 — app/(auth)/pending/page.tsx
// What it does: the account status page (/pending): waiting for approval, rejected or deactivated.

import Link from "next/link";
import { getTranslations } from "@/lib/messages";

export const metadata = { title: "Account status" };

const COPY = {
  PENDING_APPROVAL: ["pendingTitle", "pendingLead"],
  REJECTED: ["rejectedTitle", "rejectedLead"],
  DEACTIVATED: ["deactivatedTitle", "deactivatedLead"],
  ERASED: ["deactivatedTitle", "deactivatedLead"],
} as const;

export default async function PendingPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const t = await getTranslations("auth");
  const [title, lead] = COPY[(status as keyof typeof COPY) ?? "PENDING_APPROVAL"] ?? COPY.PENDING_APPROVAL;
  return (
    <div>
      <h1 className="text-h1 font-bold text-ink">{t(title)}</h1>
      <p className="mt-2 text-ink-soft">{t(lead)}</p>
      <Link href="/login" className="mt-8 inline-block text-secondary font-semibold text-green-ink underline-offset-4 hover:underline">
        {t("signIn")}
      </Link>
    </div>
  );
}
