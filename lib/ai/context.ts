// File 85 — lib/ai/context.ts
// What it does: collects the background the agents get before they answer: the student's first name and reply language,
// the context card (short summary), remembered items, the last 10 messages, the crisis and cultural guidance, and the
// verified helplines of the student's campus. It also formats that background as text for a prompt.

import "server-only";
import { prisma } from "@/lib/db";
import type { Language } from "@/lib/db/generated/prisma/enums";
import { decrypt } from "@/lib/chat/crypto";

/** Everything the agents know about the student and the conversation. */
export interface StudentContext {
  name: string;
  language: Language;
  contextCard: string | null;
  memory: string[];
  history: Array<{ role: "user" | "assistant"; content: string }>;
  knowledge: string;
  /** Verified helplines of the student's campus and of all campuses. The ONLY phone numbers a reply may contain. */
  helplines: Array<{ title: string; phone: string; body: string }>;
}

/** decrypt() that returns "" instead of throwing, so one unreadable message cannot stop the chat. */
function safeDecrypt(v: string): string {
  try {
    return decrypt(v);
  } catch {
    return "";
  }
}

/** Reads the context for one student message. `excludeMessageId` (the message being assessed) is left out of the history. */
export async function loadContext(studentId: string, conversationId: string, excludeMessageId: string): Promise<StudentContext> {
  const [user, profile, card, memory, recent, knowledge] = await Promise.all([
    prisma.user.findUnique({ where: { id: studentId }, select: { name: true, campusId: true } }),
    prisma.studentProfile.findUnique({ where: { userId: studentId }, select: { language: true } }),
    prisma.contextCard.findFirst({ where: { studentId }, orderBy: { version: "desc" }, select: { content: true } }),
    prisma.memoryItem.findMany({ where: { studentId, deletedAt: null }, orderBy: { createdAt: "desc" }, take: 12, select: { kind: true, text: true } }),
    prisma.message.findMany({
      where: { conversationId, id: { not: excludeMessageId }, sender: { in: ["STUDENT", "ASSISTANT"] } },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { sender: true, content: true },
    }),
    prisma.knowledgeRecord.findMany({ where: { active: true, type: { in: ["CRISIS_PROTOCOL", "CULTURAL"] } }, select: { title: true, body: true } }),
  ]);
  const helplines = await prisma.knowledgeRecord.findMany({
    where: { type: "HELPLINE", active: true, phone: { not: null }, OR: [{ campusId: null }, ...(user?.campusId ? [{ campusId: user.campusId }] : [])] },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    select: { title: true, phone: true, body: true },
  });
  return {
    name: user?.name.trim().split(/\s+/)[0] ?? "there",
    language: profile?.language ?? "EN",
    contextCard: card?.content ?? null,
    memory: memory.map((m) => `${m.kind.toLowerCase()}: ${m.text}`),
    history: recent
      .reverse()
      .map((m) => ({ role: m.sender === "STUDENT" ? ("user" as const) : ("assistant" as const), content: safeDecrypt(m.content) }))
      .filter((m) => m.content),
    knowledge: knowledge.map((k) => `## ${k.title}\n${k.body}`).join("\n\n"),
    helplines: helplines.map((h) => ({ title: h.title, phone: h.phone!, body: h.body })),
  };
}

/** The context as plain text for a prompt. */
export function contextBlock(ctx: StudentContext, withHistory = true): string {
  const lines = [
    `Student's first name: ${ctx.name}`,
    `Preferred language: ${ctx.language === "ROMAN_UR" ? "Roman Urdu" : "English"}`,
    `Background summary: ${ctx.contextCard ?? "none yet (new student)"}`,
  ];
  if (ctx.memory.length) lines.push(`What we remember:\n- ${ctx.memory.join("\n- ")}`);
  if (withHistory && ctx.history.length) lines.push(`Recent conversation:\n${ctx.history.map((m) => `${m.role === "user" ? "Student" : "MindGuard"}: ${m.content}`).join("\n")}`);
  return lines.join("\n");
}
