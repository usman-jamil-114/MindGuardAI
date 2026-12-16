// The memory agent: plain rules (no AI) that update the mood trend, remembered triggers and summary.

import "server-only";
import { prisma } from "@/lib/db";
import type { MoodTrend } from "@/lib/db/generated/prisma/enums";

const DAY = 86_400_000;

export function pktDay(d: Date): string {
  return new Date(d.getTime() + 5 * 3_600_000).toISOString().slice(0, 10);
}

export interface TrendResult {
  trend: MoodTrend;
  decliningDays: number;
  daily: Array<{ day: string; avg: number }>;
}

export function moodTrend(records: ReadonlyArray<{ wellnessScore: number; createdAt: Date }>): TrendResult {
  const byDay = new Map<string, number[]>();
  for (const r of records) {
    const k = pktDay(r.createdAt);
    byDay.set(k, [...(byDay.get(k) ?? []), r.wellnessScore]);
  }
  const daily = [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, v]) => ({ day, avg: Math.round((v.reduce((s, x) => s + x, 0) / v.length) * 10) / 10 }));

  let decliningDays = 0;
  for (let i = daily.length - 1; i > 0; i--) {
    if (daily[i]!.avg < daily[i - 1]!.avg) decliningDays++;
    else break;
  }
  if (daily.length < 3) return { trend: "STABLE", decliningDays, daily };

  const half = Math.floor(daily.length / 2);
  const mean = (xs: typeof daily) => xs.reduce((s, x) => s + x.avg, 0) / xs.length;
  const delta = mean(daily.slice(half)) - mean(daily.slice(0, half));
  const trend: MoodTrend = decliningDays >= 3 || delta <= -1 ? "DECLINING" : delta >= 1 ? "IMPROVING" : "STABLE";
  return { trend, decliningDays, daily };
}

function countEach(words: string[]): Array<[string, number]> {
  const counts = new Map<string, number>();
  for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
  return [...counts];
}

export async function refreshMemory(studentId: string): Promise<{ trend: MoodTrend; decliningDays: number; cardVersion: number | null }> {
  const since = new Date(Date.now() - 14 * DAY);
  const [user, moods, existing, lastCard, convCount] = await Promise.all([
    prisma.user.findUnique({ where: { id: studentId }, select: { name: true } }),
    prisma.moodRecord.findMany({
      where: { studentId, createdAt: { gte: since }, message: { conversation: { deletedAt: null } } },
      orderBy: { createdAt: "asc" },
      select: { wellnessScore: true, createdAt: true, predominantEmotion: true, symptoms: true },
    }),
    prisma.memoryItem.findMany({ where: { studentId }, select: { kind: true, text: true } }),
    prisma.contextCard.findFirst({ where: { studentId }, orderBy: { version: "desc" }, select: { version: true, content: true, trend: true } }),
    prisma.conversation.count({ where: { studentId, deletedAt: null } }),
  ]);
  if (!user) return { trend: "STABLE", decliningDays: 0, cardVersion: null };

  const { trend, decliningDays } = moodTrend(moods);

  const repeated = countEach(moods.flatMap((m) => m.symptoms)).filter(([, times]) => times >= 2);
  const known = new Set(existing.map((m) => m.text.toLowerCase()));
  const fresh = repeated.filter(([symptom]) => !known.has(symptom.toLowerCase()));
  if (fresh.length) await prisma.memoryItem.createMany({ data: fresh.map(([text]) => ({ studentId, kind: "TRIGGER" as const, text })) });

  const live = await prisma.memoryItem.findMany({ where: { studentId, deletedAt: null }, select: { kind: true, text: true } });
  const triggers = live.filter((m) => m.kind === "TRIGGER").map((m) => m.text);
  const emotions = countEach(moods.map((m) => m.predominantEmotion))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([e]) => e);
  const first = user.name.split(" ")[0];
  const parts = [
    `${first} has had ${convCount} conversation${convCount === 1 ? "" : "s"} with MindGuard.`,
    moods.length
      ? `Over the last two weeks their mood has been ${trend.toLowerCase()}${decliningDays >= 2 ? ` (${decliningDays} days lower in a row)` : ""}; they most often felt ${emotions.join(" and ")}.`
      : "No mood readings yet.",
    triggers.length ? `Things that often come up: ${triggers.join(", ")}.` : "",
  ].filter(Boolean);
  const content = parts.join(" ");

  if (lastCard?.content === content && lastCard.trend === trend) return { trend, decliningDays, cardVersion: lastCard.version };
  const version = (lastCard?.version ?? 0) + 1;
  try {
    await prisma.contextCard.create({ data: { studentId, version, content, trend, decliningDays } });
  } catch {
  }
  return { trend, decliningDays, cardVersion: version };
}
