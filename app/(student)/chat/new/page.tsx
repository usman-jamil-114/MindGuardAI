// File 70 — app/(student)/chat/new/page.tsx
// What it does: a blank conversation (/chat/new). Nothing is stored until the first message is sent.

import { cookies } from "next/headers";
import { ChatThread } from "@/components/chat/chat-thread";
import { activeCaseCounselor, activeCaseState, bannerDismissCookie, hasChatConsent, lastRiskAt } from "@/lib/chat/queries";
import { requireRole } from "@/lib/auth/session";

export const metadata = { title: "Chat" };
export const dynamic = "force-dynamic";

/** A blank conversation. Nothing is stored until the first message is sent; then the thread moves to /chat/<id>. */
export default async function NewConversationPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireRole(["STUDENT"]);
  const { q } = await searchParams;
  const [caseState, counselor, consentOk, riskAt, jar] = await Promise.all([activeCaseState(user.id), activeCaseCounselor(user.id), hasChatConsent(user.id), lastRiskAt(user.id), cookies()]);
  return (
    <ChatThread
      key="new"
      conversationId="new"
      title="New conversation"
      initialMessages={[]}
      userId={user.id}
      initialLastRiskAt={riskAt}
      initialDismissedAt={Number(jar.get(bannerDismissCookie(user.id))?.value) || null}
      initialFlagged={false}
      initialCaseState={caseState}
      initialCounselor={counselor}
      consentOk={consentOk}
      initialQuery={q}
      debug={process.env.SHOW_DEBUG === "1"}
    />
  );
}
