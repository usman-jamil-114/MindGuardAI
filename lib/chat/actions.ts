// File 27 — lib/chat/actions.ts
// What it does: the server actions of the chat. sendMessage: saves the message, checks risk and mood at the same time,
// opens a case and alerts counselors on HIGH risk, writes the reply and refreshes the memory. deleteConversation: hides
// or erases a conversation. The database steps are in messages.ts (File 25).

"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { prisma } from "@/lib/db";
import { Prisma } from "@/lib/db/generated/prisma/client";
import { requireRole } from "@/lib/auth/session";
import { assessRisk } from "@/lib/ai/crisis";
import { loadContext, type StudentContext } from "@/lib/ai/context";
import { refreshMemory } from "@/lib/ai/memory";
import { analyseMood, type MoodResult } from "@/lib/ai/mood";
import { replyOrFallback, safeReply } from "@/lib/ai/reply";
import { isElevated, type RiskLevel } from "@/lib/ai/risk";
import { saveRuns, type RunRecord } from "@/lib/ai/runs";
import { audit } from "@/lib/audit";
import { decideDeletion, type DeletionMode } from "./deletion";
import { escalate } from "./escalation";
import { activeCaseState, crisisSupportActive, hasChatConsent, helplinesFor, type CaseState, type Helpline } from "./queries";
import { saveAssessment, saveAssistantReply, saveStudentMessage } from "./messages";

/** What the chat screen gets back after a send. */
export type SendResult = {
  ok: boolean;
  error?: string;
  conversationId?: string;
  /** Risk of the student's message. */
  risk?: RiskLevel;
  /** True when the crisis banner must show (MEDIUM/HIGH now, an active case, or a recent risk message). */
  banner?: boolean;
  caseState?: CaseState;
  /** The helplines to show next to the banner (empty when the banner is off). */
  helplines?: Helpline[];
};

/** At most this many messages per student in the window below (a flood guard). */
const RATE = { count: 30, minutes: 10 };

/** A student sends a message and gets the AI's reply. conversationId = null starts a new conversation. */
export async function sendMessage(input: { conversationId: string | null; text: string }): Promise<SendResult> {
  const user = await requireRole(["STUDENT"]); // who is calling? the session says, never the form

  const text = input.text.trim();
  if (!text) return { ok: false, error: "Write a message first." };
  if (text.length > 2000) return { ok: false, error: "The message is too long (2000 characters at most)." };

  // Chat needs the three required consents. Withdrawing one pauses the chat.
  if (!(await hasChatConsent(user.id))) return { ok: false, error: "Chat is paused until you accept the required consents in Account." };

  // Flood guard: when the limit is reached the campus helplines are shown with the error.
  const since = new Date(Date.now() - RATE.minutes * 60_000);
  const recent = await prisma.message.count({ where: { sender: "STUDENT", createdAt: { gte: since }, conversation: { studentId: user.id } } });
  if (recent >= RATE.count) {
    return {
      ok: false,
      error: "You're sending messages very quickly. Take a breath and try again in a few minutes.",
      banner: true,
      helplines: await helplinesFor(user.campusId),
    };
  }

  // 1. Save the student's message FIRST, so it is never lost if anything below fails.
  const saved = await saveStudentMessage(user.id, input.conversationId, text);
  if (!saved) return { ok: false, error: "Conversation not found." };

  // 2. Risk check and mood analysis run AT THE SAME TIME. If the check itself breaks, the message counts as MEDIUM.
  let ctx: StudentContext | null = null;
  let risk: RiskLevel = "MEDIUM";
  let mood: MoodResult | null = null;
  let runs: RunRecord[] = [];
  let crisis: Awaited<ReturnType<typeof assessRisk>> | null = null;
  try {
    ctx = await loadContext(user.id, saved.conversationId, saved.messageId);
    const [c, m] = await Promise.all([assessRisk(text, ctx), analyseMood(text, ctx)]);
    crisis = c;
    risk = c.risk;
    mood = m.mood;
    runs = [...c.runs, ...m.runs];
  } catch (error) {
    console.error("[chat] assessment failed, treating the message as MEDIUM:", error);
  }
  await saveAssessment({ studentId: user.id, conversationId: saved.conversationId, messageId: saved.messageId, risk, mood });
  await saveRuns(saved.messageId, runs);

  // 3. HIGH risk opens (or reuses) the student's case and alerts the on-call counselors. Emails go out after the response.
  if (crisis && risk === "HIGH") {
    const warningSigns = [...new Set([...crisis.passes.flatMap((p) => [...(p.output?.directSigns ?? []), ...(p.output?.indirectSigns ?? [])]), ...crisis.keyword.matches])].slice(0, 12);
    const { deliver } = await escalate({
      studentId: user.id,
      triggerMessageId: saved.messageId,
      warningSigns,
      summary: {
        passes: crisis.passes.map((p) => ({ pass: p.pass, ok: p.ok, level: p.output?.riskLevel ?? "MEDIUM", reason: p.output?.reason ?? p.error ?? "" })),
        keywordMatches: crisis.keyword.matches,
      },
    });
    after(deliver);
  }

  const caseState = await activeCaseState(user.id);
  const banner = isElevated(risk) || caseState !== "NONE" || (await crisisSupportActive(user.id));

  // 4. The reply knows the risk, the mood, the memory and the helplines. If the AI fails, a safe fallback is used.
  const reply = ctx
    ? await replyOrFallback(text, ctx, risk, mood)
    : { text: safeReply("EN", false), fallback: true, sanitized: false, runs: [] as RunRecord[] };
  const replyId = await saveAssistantReply(saved.conversationId, reply.text);
  await saveRuns(replyId, reply.runs);

  // When the reply could not be written, the support numbers are shown even for a low-risk message.
  const showHelplines = banner || reply.fallback;
  after(() => refreshMemory(user.id).catch(() => undefined)); // rebuild trend, remembered items and context card

  revalidatePath("/chat", "layout");
  return {
    ok: true,
    conversationId: saved.conversationId,
    risk,
    banner: showHelplines,
    caseState,
    helplines: showHelplines ? await helplinesFor(user.campusId) : [],
  };
}

/**
 * A student deletes one of their conversations. Ordinary conversations are erased for good (with the mood data made
 * from them). Flagged, case-linked or still-processing ones are only hidden (deletedAt), so a counselor of an active
 * case can still read them. Everything runs in one transaction that locks the conversation first.
 */
export async function deleteConversation(id: string): Promise<{ ok: boolean; mode?: DeletionMode; error?: string }> {
  const user = await requireRole(["STUDENT"]);
  let mode: DeletionMode | null = null;
  try {
    mode = await prisma.$transaction(async (tx) => {
      // Lock the (owned, not yet deleted) conversation and its messages; anything that writes to them waits.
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

      // Hard delete, step by step instead of relying on cascades.
      const ids = messages.map((m) => m.id);
      // Agent runs carry token numbers used for usage reports: keep the numbers, drop the message link and its output.
      await tx.agentRun.updateMany({ where: { messageId: { in: ids } }, data: { messageId: null, output: Prisma.DbNull } });
      await tx.moodRecord.deleteMany({ where: { messageId: { in: ids } } }); // mood readings come from the message text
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
    after(() => refreshMemory(user.id).catch(() => undefined)); // rebuild the context card without this conversation
  }
  revalidatePath("/chat", "layout");
  return { ok: true, mode: mode ?? undefined };
}
