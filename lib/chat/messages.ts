// The database steps of sending a message: save the student's message, save the risk and mood results (and the AI call records), and save the AI's reply. sendMessage in actions.ts calls them in order.

import "server-only";
import { prisma } from "@/lib/db";
import type { MoodResult } from "@/lib/ai/mood";
import { isElevated, type RiskLevel } from "@/lib/ai/risk";
import { encrypt } from "./crypto";

export async function saveStudentMessage(studentId: string, conversationId: string | null, text: string) {
  const content = encrypt(text);

  if (conversationId === null) {
    const created = await prisma.conversation.create({
      data: {
        studentId,
        title: encrypt(text.length > 60 ? `${text.slice(0, 57)}…` : text),
        messages: { create: { sender: "STUDENT", content } },
      },
      select: { id: true, messages: { select: { id: true } } },
    });
    return { conversationId: created.id, messageId: created.messages[0].id };
  }

  const owned = await prisma.conversation.findFirst({
    where: { id: conversationId, studentId, deletedAt: null },
    select: { id: true },
  });
  if (!owned) return null;

  const [saved] = await prisma.$transaction([
    prisma.message.create({ data: { conversationId: owned.id, sender: "STUDENT", content }, select: { id: true } }),
    prisma.conversation.update({ where: { id: owned.id }, data: { lastMessageAt: new Date() } }),
  ]);
  return { conversationId: owned.id, messageId: saved.id };
}

export async function saveAssessment(args: {
  studentId: string;
  conversationId: string;
  messageId: string;
  risk: RiskLevel;
  mood: MoodResult | null;
}) {
  const { studentId, conversationId, messageId, risk, mood } = args;
  await prisma.$transaction([
    prisma.message.update({ where: { id: messageId }, data: { riskLevel: risk } }),
    prisma.conversation.update({
      where: { id: conversationId },
      data: { currentRisk: risk, ...(isElevated(risk) ? { riskFlagged: true } : {}) },
    }),
    ...(mood
      ? [
          prisma.moodRecord.create({
            data: {
              messageId,
              studentId,
              emotions: mood.emotions,
              predominantEmotion: mood.predominantEmotion,
              sentiment: mood.sentiment,
              wellnessScore: mood.wellnessScore,
              severity: mood.severity,
              symptoms: mood.symptoms,
              depressionCategory: mood.depressionCategory,
            },
          }),
        ]
      : []),
  ]);
}

export async function saveAssistantReply(conversationId: string, reply: string) {
  const [saved] = await prisma.$transaction([
    prisma.message.create({ data: { conversationId, sender: "ASSISTANT", content: encrypt(reply) }, select: { id: true } }),
    prisma.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: new Date() } }),
  ]);
  return saved.id;
}
