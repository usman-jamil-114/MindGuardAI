// Makes the chat area exactly one screen tall so only the messages scroll.

import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth/session";

export const maxDuration = 60;

export default async function ChatLayout({ children }: { children: ReactNode }) {
  await requireRole(["STUDENT"]);
  return (
    <div className="flex h-[calc(100dvh-4rem)] min-h-0 md:h-dvh">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">{children}</div>
    </div>
  );
}
