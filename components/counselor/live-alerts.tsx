"use client";

// File 116 — components/counselor/live-alerts.tsx
// What it does: checks every 15 seconds while a counselor has the console open and shows a toast for each new case
// alert, with a button to open the case.

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

/** Polls for new case alerts while a counselor has the console open and shows a toast. */
export function LiveAlerts() {
  const router = useRouter();
  const since = useRef(new Date().toISOString());
  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/counselor/alerts?after=${encodeURIComponent(since.current)}`, { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as {
            alerts: Array<{
              id: string;
              title: string;
              body: string;
              link: string | null;
            }>;
            now: string;
          };
          since.current = data.now;
          for (const a of data.alerts) {
            toast.error(a.title, {
              id: a.id,
              description: a.body,
              duration: 30_000,
              action: a.link ? { label: "Open case", onClick: () => router.push(a.link!) } : undefined,
            });
          }
          if (data.alerts.length) router.refresh();
        }
      } catch {
        /* offline: try again next tick */
      }
      if (!stop) setTimeout(tick, 15_000);
    };
    const first = setTimeout(tick, 15_000);
    return () => {
      stop = true;
      clearTimeout(first);
    };
  }, [router]);
  return null;
}
