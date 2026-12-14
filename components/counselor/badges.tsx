// File 114 — components/counselor/badges.tsx
// What it does: small labels and a helper for the counselor screens: the risk badge (High/Medium/Low), the case status
// badge, and "waited" which turns two times into "12 min" or "3 h 5 min".

import { Badge } from "@/components/ui/badge";

/** A coloured badge for a risk level. */
export function RiskBadge({ level }: { level: string }) {
  const tone = level === "HIGH" ? "signal" : level === "MEDIUM" ? "warn" : "neutral";
  return (
    <Badge tone={tone} dot>
      {level === "HIGH" ? "High risk" : level === "MEDIUM" ? "Medium risk" : level === "LOW" ? "Low risk" : "No risk"}
    </Badge>
  );
}

/** A coloured badge for a case status. */
export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, ["signal" | "warn" | "ok" | "neutral", string]> = {
    OPEN: ["signal", "Open"],
    ACKNOWLEDGED: ["warn", "Acknowledged"],
    RESOLVED: ["ok", "Resolved"],
    FALSE_POSITIVE: ["neutral", "False positive"],
  };
  const [tone, label] = map[status] ?? ["neutral", status];
  return <Badge tone={tone}>{label}</Badge>;
}

/** How long between two times, in plain words. */
export function waited(from: Date, to: Date = new Date()) {
  const m = Math.max(0, Math.round((+to - +from) / 60_000));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} h ${m % 60} min`;
  return `${Math.floor(h / 24)} days`;
}
