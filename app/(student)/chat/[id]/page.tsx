// File 71 — app/(student)/chat/[id]/page.tsx
// What it does: one conversation (/chat/<id>). Only its owner can open it; anyone else gets "not found".

import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { ChatThread } from "@/components/chat/chat-thread";
import { activeCaseCounselor, activeCaseState, bannerDismissCookie, hasChatConsent, lastRiskAt } from "@/lib/chat/queries";
import { getConversation } from "@/lib/chat/queries";
import { requireRole } from "@/lib/auth/session";

export const metadata = { title: "Chat" };
export const dynamic = "force-dynamic";

/** A conversation. Only its owner can open it: anyone else gets "not found". */
export default async function ConversationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string }> }) {
  const user = await requireRole(["STUDENT"]);
  const [{ id }, { q }] = await Promise.all([params, searchParams]);
  const convo = await getConversation(user.id, id);
  if (!convo) notFound();
  const [caseState, counselor, consentOk, riskAt, jar] = await Promise.all([activeCaseState(user.id), activeCaseCounselor(user.id), hasChatConsent(user.id), lastRiskAt(user.id), cookies()]);

  return (
    <ChatThread
      key={convo.id}
      conversationId={convo.id}
      title={convo.title}
      initialMessages={convo.messages.map((m) => ({ id: m.id, sender: m.sender, text: m.text, at: m.at, risk: m.riskLevel, mood: m.mood }))}
      userId={user.id}
      initialLastRiskAt={riskAt}
      initialDismissedAt={Number(jar.get(bannerDismissCookie(user.id))?.value) || null}
      initialFlagged={convo.flagged}
      initialCaseState={caseState}
      initialCounselor={counselor}
      consentOk={consentOk}
      initialQuery={q}
      debug={process.env.SHOW_DEBUG === "1"}
    />
  );
}
