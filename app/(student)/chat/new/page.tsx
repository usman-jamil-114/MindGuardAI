// A blank conversation (/chat/new).

import { cookies } from "next/headers";
import { ChatThread } from "@/components/chat/chat-thread";
import { activeCaseCounselor, activeCaseState, bannerDismissCookie, hasChatConsent } from "@/lib/chat/queries";
import { requireRole } from "@/lib/auth/session";

export const metadata = { title: "Chat" };
export const dynamic = "force-dynamic";

export default async function NewConversationPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireRole(["STUDENT"]);
  const { q } = await searchParams;
  const [caseState, counselor, consentOk, jar] = await Promise.all([activeCaseState(user.id), activeCaseCounselor(user.id), hasChatConsent(user.id), cookies()]);
  return (
    <ChatThread
      key="new"
      conversationId="new"
      title="New conversation"
      initialMessages={[]}
      userId={user.id}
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
