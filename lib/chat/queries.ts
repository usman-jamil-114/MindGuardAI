// File 26 — lib/chat/queries.ts
// What it does: the database reads for the chat screens: the student's conversation list, one conversation with its
// decrypted messages (owner only), the helplines of a campus, the crisis banner state, the case state, and the check that
// the student has given the consents chat needs.

import "server-only";
import { prisma } from "@/lib/db";
import { REQUIRED_CONSENTS, type ConsentType } from "@/lib/auth/consents";
import { currentConsents } from "@/lib/auth/account";
import { isElevated, type RiskLevel } from "@/lib/ai/risk";
import { decrypt } from "./crypto";

/** decrypt() that shows a placeholder instead of throwing, so one bad message cannot break a screen. */
export function safeDecrypt(v: string): string {
  try {
    return decrypt(v);
  } catch {
    return "[message could not be decrypted]";
  }
}

/** The student's conversations, newest first, with decrypted titles. Deleted ones and empty ones are left out. */
export async function listConversations(studentId: string) {
  const rows = await prisma.conversation.findMany({
    where: { studentId, deletedAt: null, messages: { some: { sender: { in: ["STUDENT", "ASSISTANT"] } } } },
    orderBy: { lastMessageAt: "desc" },
    select: { id: true, title: true, lastMessageAt: true, riskFlagged: true },
  });
  return rows.map((r) => ({
    id: r.id,
    title: r.title ? safeDecrypt(r.title) : "New conversation",
    lastMessageAt: r.lastMessageAt.toISOString(),
    flagged: r.riskFlagged,
  }));
}

/** A verified helpline as shown to students. */
export interface Helpline {
  id: string;
  title: string;
  phone: string;
  body: string;
}

/** The helplines a student of this campus sees: the ones for all campuses plus the campus's own. The only source of numbers. */
export async function helplinesFor(campusId: string | null): Promise<Helpline[]> {
  const rows = await prisma.knowledgeRecord.findMany({
    where: { type: "HELPLINE", active: true, phone: { not: null }, OR: [{ campusId: null }, ...(campusId ? [{ campusId }] : [])] },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    select: { id: true, title: true, phone: true, body: true },
  });
  return rows.map((r) => ({ id: r.id, title: r.title, phone: r.phone!, body: r.body }));
}

/** How many days crisis information stays visible after the last medium or high risk message. */
export const CRISIS_SUPPORT_DAYS = 7;

/** True while a case is active or a MEDIUM/HIGH message was sent in the last 7 days. */
export async function crisisSupportActive(studentId: string): Promise<boolean> {
  const since = new Date(Date.now() - CRISIS_SUPPORT_DAYS * 86_400_000);
  const [activeCase, recentRisk] = await Promise.all([
    prisma.case.findFirst({ where: { studentId, status: { in: ["OPEN", "ACKNOWLEDGED"] } }, select: { id: true } }),
    prisma.message.findFirst({
      where: { sender: "STUDENT", riskLevel: { in: ["MEDIUM", "HIGH"] }, createdAt: { gte: since }, conversation: { studentId } },
      select: { id: true },
    }),
  ]);
  return Boolean(activeCase || recentRisk);
}

/** When the latest MEDIUM or HIGH message was sent (in the last 7 days), as milliseconds, or null. Drives the crisis banner. */
export async function lastRiskAt(studentId: string): Promise<number | null> {
  const since = new Date(Date.now() - CRISIS_SUPPORT_DAYS * 86_400_000);
  const m = await prisma.message.findFirst({
    where: { sender: "STUDENT", riskLevel: { in: ["MEDIUM", "HIGH"] }, createdAt: { gte: since }, conversation: { studentId } },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  return m ? m.createdAt.getTime() : null;
}

/** Name of the cookie the banner's close button sets (it holds the time of the closing). */
export const bannerDismissCookie = (userId: string) => `mg_cd_${userId}`;

export type CaseState = "NONE" | "OPEN" | "ACKNOWLEDGED";

/** The student's active case: none, open (waiting for a counselor) or acknowledged (a counselor took it). */
export async function activeCaseState(studentId: string): Promise<CaseState> {
  const c = await prisma.case.findFirst({ where: { studentId, status: { in: ["OPEN", "ACKNOWLEDGED"] } }, select: { status: true } });
  return (c?.status as CaseState | undefined) ?? "NONE";
}

/** The counselor who took the student's case, so the student can contact them. */
export interface CaseCounselor {
  name: string;
  email: string;
  phone: string | null;
}

/** The counselor of the student's acknowledged case, or null. */
export async function activeCaseCounselor(studentId: string): Promise<CaseCounselor | null> {
  const c = await prisma.case.findFirst({
    where: { studentId, status: "ACKNOWLEDGED" },
    select: { acknowledgedBy: { select: { name: true, email: true, counselorProfile: { select: { phone: true } } } } },
  });
  const u = c?.acknowledgedBy;
  return u ? { name: u.name, email: u.email, phone: u.counselorProfile?.phone ?? null } : null;
}

/** One conversation with decrypted messages. Owner only (the owner check is inside the query). Deleted ones are not found. */
export async function getConversation(studentId: string, id: string) {
  const c = await prisma.conversation.findFirst({
    where: { id, studentId, deletedAt: null },
    select: {
      id: true,
      title: true,
      riskFlagged: true,
      messages: {
        where: { sender: { in: ["STUDENT", "ASSISTANT"] } },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          sender: true,
          content: true,
          riskLevel: true,
          createdAt: true,
          moodRecord: { select: { predominantEmotion: true, wellnessScore: true, severity: true } },
        },
      },
    },
  });
  if (!c) return null;
  return {
    id: c.id,
    title: c.title ? safeDecrypt(c.title) : "New conversation",
    flagged: c.riskFlagged,
    messages: c.messages.map((m) => ({
      id: m.id,
      sender: m.sender,
      text: safeDecrypt(m.content),
      riskLevel: m.riskLevel as RiskLevel | null,
      mood: m.moodRecord,
      at: m.createdAt.toISOString(),
    })),
  };
}

/** Chat needs all three required consents. Withdrawing one pauses the chat. */
export async function hasChatConsent(userId: string): Promise<boolean> {
  const c: Partial<Record<ConsentType, boolean>> = await currentConsents(userId);
  return REQUIRED_CONSENTS.every((t) => c[t]);
}

/** Shows the crisis banner for MEDIUM or HIGH (kept here so screens and actions use one rule). */
export const showsCrisisBanner = isElevated;
