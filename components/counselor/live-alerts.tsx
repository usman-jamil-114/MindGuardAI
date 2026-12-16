// Checks every 15 seconds while a counselor has the console open and shows a toast for each new case alert, with a button to open the case.

"use client";


import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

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
