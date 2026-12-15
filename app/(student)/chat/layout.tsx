// File 68 — app/(student)/chat/layout.tsx
// What it does: makes the chat area exactly one screen tall so only the messages scroll. It also allows the chat (and its
// send-message action) up to 60 seconds on Vercel, because the risk, mood and reply AI calls together can take a while.

import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth/session";

/** Vercel: the longest a chat request may run, in seconds. */
export const maxDuration = 60;

/**
 * The chat area is exactly one screen tall, so the message list scrolls inside it and the input stays at the
 * bottom. Under md the mobile top bar (h-16) sits above it; from md up the sidebar is a column and there is no bar.
 */
export default async function ChatLayout({ children }: { children: ReactNode }) {
  await requireRole(["STUDENT"]);
  return (
    <div className="flex h-[calc(100dvh-4rem)] min-h-0 md:h-dvh">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">{children}</div>
    </div>
  );
}
