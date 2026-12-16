// The server actions of the chat. sendMessage: saves the message, checks risk and mood at the same time, opens a case and alerts the on-call counselors in the app on HIGH risk, writes the reply and refreshes the memory. deleteConversation: hides or erases a conversation.

"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { prisma } from "@/lib/db";
import { Prisma } from "@/lib/db/generated/prisma/client";
import { requireRole } from "@/lib/auth/session";
import { assessRisk } from "@/lib/ai/crisis";
import { loadContext } from "@/lib/ai/context";
import { keywordRisk } from "@/lib/ai/keywords";
import { refreshMemory } from "@/lib/ai/memory";
import { analyseMood } from "@/lib/ai/mood";
import { replyOrFallback, safeReply } from "@/lib/ai/reply";
import { isElevated, raiseOnly, type RiskLevel } from "@/lib/ai/risk";
import { saveRuns, type RunRecord } from "@/lib/ai/runs";
import { audit } from "@/lib/audit";
import { decideDeletion, type DeletionMode } from "./deletion";
import { escalate } from "./escalation";
import { activeCaseState, hasChatConsent, type CaseState } from "./queries";
import { saveAssessment, saveAssistantReply, saveStudentMessage } from "./messages";

export type SendResult = {
  ok: boolean;
  error?: string;
  conversationId?: string;
  risk?: RiskLevel;
  banner?: boolean;
  caseState?: CaseState;
};

const RATE = { count: 30, minutes: 10 };

type Crisis = Awaited<ReturnType<typeof assessRisk>>;

async function whyNotAllowed(studentId: string, text: string): Promise<string | null> {
  if (!text) return "Write a message first.";
  if (text.length > 2000) return "The message is too long (2000 characters at most).";
  if (!(await hasChatConsent(studentId))) return "Chat is paused until you accept the required consents in Account.";

  const since = new Date(Date.now() - RATE.minutes * 60_000);
  const recent = await prisma.message.count({ where: { sender: "STUDENT", createdAt: { gte: since }, conversation: { studentId } } });
  if (recent >= RATE.count) return "You're sending messages very quickly. Take a breath and try again in a few minutes.";
  return null;
}

async function assess(studentId: string, conversationId: string, messageId: string, text: string) {
  try {
    const ctx = await loadContext(studentId, conversationId, messageId);
    const [crisis, mood] = await Promise.all([assessRisk(text, ctx), analyseMood(text, ctx)]);
    return { ctx, crisis, risk: crisis.risk, mood: mood.mood, runs: [...crisis.runs, ...mood.runs] };
  } catch (error) {
    console.error("[chat] assessment failed, using MEDIUM or the keyword level:", error);
    const risk = raiseOnly("MEDIUM", keywordRisk(text).level);
    return { ctx: null, crisis: null, risk, mood: null, runs: [] as RunRecord[] };
  }
}

async function alertCounselors(studentId: string, messageId: string, text: string, crisis: Crisis | null) {
  const passes = crisis?.passes ?? [];
  const keywords = keywordRisk(text).matches;
  const signs = passes.flatMap((p) => [...(p.output?.directSigns ?? []), ...(p.output?.indirectSigns ?? [])]);

  await escalate({
    studentId,
    triggerMessageId: messageId,
    warningSigns: [...new Set([...signs, ...keywords])].slice(0, 12),
    summary: {
      passes: passes.map((p) => ({ pass: p.pass, ok: p.ok, level: p.output?.riskLevel ?? "MEDIUM", reason: p.output?.reason ?? p.error ?? "" })),
      keywordMatches: keywords,
    },
  });
}

export async function sendMessage(input: { conversationId: string | null; text: string }): Promise<SendResult> {
  const user = await requireRole(["STUDENT"]);
  const text = input.text.trim();

  const problem = await whyNotAllowed(user.id, text);
  if (problem) return { ok: false, error: problem };

  const saved = await saveStudentMessage(user.id, input.conversationId, text);
  if (!saved) return { ok: false, error: "Conversation not found." };
  const { conversationId, messageId } = saved;

  const { ctx, crisis, risk, mood, runs } = await assess(user.id, conversationId, messageId, text);
  await saveAssessment({ studentId: user.id, conversationId, messageId, risk, mood });
  await saveRuns(messageId, runs);

  if (risk === "HIGH") await alertCounselors(user.id, messageId, text, crisis);

  const reply = ctx
    ? await replyOrFallback(text, ctx, risk, mood)
    : { text: safeReply("EN", risk === "HIGH"), runs: [] as RunRecord[] };
  const replyId = await saveAssistantReply(conversationId, reply.text);
  await saveRuns(replyId, reply.runs);

  after(() => refreshMemory(user.id).catch(() => undefined));
  revalidatePath("/chat", "layout");

  return { ok: true, conversationId, risk, banner: isElevated(risk), caseState: await activeCaseState(user.id) };
}

export async function deleteConversation(id: string): Promise<{ ok: boolean; mode?: DeletionMode; error?: string }> {
  const user = await requireRole(["STUDENT"]);
  let mode: DeletionMode | null = null;
  try {
    mode = await prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: string }>>`SELECT id FROM "Conversation" WHERE id = ${id} AND "studentId" = ${user.id} AND "deletedAt" IS NULL FOR UPDATE`;
      if (locked.length === 0) return null;
      await tx.$queryRaw`SELECT id FROM "Message" WHERE "conversationId" = ${id} FOR UPDATE`;

      const convo = await tx.conversation.findUniqueOrThrow({ where: { id }, select: { riskFlagged: true, currentRisk: true } });
      const messages = await tx.message.findMany({ where: { conversationId: id }, select: { id: true, sender: true, riskLevel: true, createdAt: true } });
      const visible = messages.filter((m) => m.sender !== "SYSTEM");
      const studentMsgs = messages.filter((m) => m.sender === "STUDENT");
      const [caseCount, readCount] = await Promise.all([
        tx.case.count({ where: { triggerMessage: { conversationId: id } } }),
        tx.auditLog.count({ where: { action: "CONVERSATION_READ", targetType: "Conversation", targetId: id } }),
      ]);

      const decision = decideDeletion({
        messageCount: visible.length,
        riskFlagged: convo.riskFlagged,
        currentRisk: convo.currentRisk,
        hasElevatedMessage: messages.some((m) => m.riskLevel === "MEDIUM" || m.riskLevel === "HIGH"),
        hasCase: caseCount > 0,
        readByCounselor: readCount > 0,
        hasUnassessedStudentMessage: studentMsgs.some((m) => m.riskLevel === null),
        lastStudentMessageAt: studentMsgs.reduce<Date | null>((a, m) => (a === null || m.createdAt > a ? m.createdAt : a), null),
      });

      if (decision === "soft") {
        await tx.conversation.update({ where: { id }, data: { deletedAt: new Date() } });
        return "soft";
      }

      const ids = messages.map((m) => m.id);
      await tx.agentRun.updateMany({ where: { messageId: { in: ids } }, data: { messageId: null, output: Prisma.DbNull } });
      await tx.moodRecord.deleteMany({ where: { messageId: { in: ids } } });
      await tx.message.deleteMany({ where: { conversationId: id } });
      await tx.conversation.delete({ where: { id } });
      return "hard";
    });
  } catch (e) {
    console.error("[chat] delete conversation failed", e);
    return { ok: false, error: "Could not delete the conversation. Try again." };
  }

  if (mode) {
    await audit({ actorId: user.id, action: "CONVERSATION_DELETED", targetType: "Conversation", targetId: id, studentId: user.id, meta: { mode } }).catch(() => undefined);
    after(() => refreshMemory(user.id).catch(() => undefined));
  }
  revalidatePath("/chat", "layout");
  return { ok: true, mode: mode ?? undefined };
}
