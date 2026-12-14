// File 93 — lib/counselor/queries.ts
// What it does: the database reads of the counselor screens: the active cases of the counselor's campus (highest risk first), one case with the reason it was raised, the flagged conversations of the case (decrypted, only while the case is active), and the dashboard numbers.

import "server-only";
import { prisma } from "@/lib/db";
import type { CaseStatus } from "@/lib/db/generated/prisma/enums";
import { requireRole } from "@/lib/auth/session";
import { safeDecrypt } from "@/lib/chat/queries";
import { parseEmergencyContact } from "@/lib/auth/emergency-contact";

/** The caller must be an approved counselor with a campus. */
export async function requireCounselor() {
  const user = await requireRole(["COUNSELOR"]);
  if (!user.campusId) throw new Error("Counselor has no campus");
  return user as typeof user & { campusId: string };
}

/** The registration number as text, for example SP23-BCS-001. */
export function registration(p: { term: string | null; year: number | null; program: string | null; rollNo: string | null } | null) {
  return p?.term && p.year ? `${p.term}${String(p.year).slice(2)}-${p.program ?? ""}-${p.rollNo ?? ""}` : "Not set";
}

const ACTIVE: CaseStatus[] = ["OPEN", "ACKNOWLEDGED"];
const RISK_ORDER = { HIGH: 0, MEDIUM: 1, LOW: 2, NONE: 3 } as const;

/** active cases of the counselor's campus, highest risk then longest waiting first. */
export async function activeCases(campusId: string) {
  const rows = await prisma.case.findMany({
    where: { campusId, status: { in: ACTIVE } },
    orderBy: { openedAt: "asc" },
    select: {
      id: true, status: true, riskLevel: true, openedAt: true, acknowledgedAt: true, warningSigns: true,
      acknowledgedBy: { select: { name: true } },
      student: { select: { name: true, studentProfile: { select: { term: true, year: true, program: true, rollNo: true } } } },
    },
  });
  return rows.sort((a, b) => RISK_ORDER[a.riskLevel] - RISK_ORDER[b.riskLevel] || +a.openedAt - +b.openedAt);
}

export interface CaseSummary {
  riskLevel: string;
  warningSigns: string[];
  contextCard?: string | null;
  passes?: Array<{ pass: number; ok: boolean; level: string; reason: string }>;
  keywordMatches?: string[];
}

/** full case for one campus, including why the risk was raised. */
export async function caseDetail(campusId: string, id: string) {
  const c = await prisma.case.findFirst({
    where: { id, campusId },
    select: {
      id: true, status: true, riskLevel: true, warningSigns: true, summary: true, openedAt: true, acknowledgedAt: true, resolvedAt: true, outcomeNote: true,
      acknowledgedBy: { select: { name: true } },
      alerts: { select: { channel: true, status: true, counselor: { select: { name: true } } }, orderBy: { createdAt: "asc" } },
      student: {
        select: {
          id: true, name: true, email: true,
          studentProfile: { select: { term: true, year: true, program: true, rollNo: true, phone: true, emergencyContact: true } },
        },
      },
    },
  });
  if (!c) return null;
  // the student's email, phone and emergency contact are shown only while the case is open or acknowledged
  const active = ACTIVE.includes(c.status);
  const contact = active ? { email: c.student.email, phone: c.student.studentProfile?.phone ? safeDecrypt(c.student.studentProfile.phone) : null, emergency: parseEmergencyContact(c.student.studentProfile?.emergencyContact) } : null;
  const latestMood = await prisma.moodRecord.findMany({
    where: { studentId: c.student.id },
    orderBy: { createdAt: "desc" },
    take: 7,
    select: { wellnessScore: true, createdAt: true },
  });
  return { ...c, student: { id: c.student.id, name: c.student.name }, contact, summary: c.summary as unknown as CaseSummary, reg: registration(c.student.studentProfile), latestMood };
}

/**
 * Every flagged conversation of the case's student (a case can have several), full transcript, oldest first.
 * Limited to the counselor's campus. Includes student-deleted conversations because flagged ones stay readable.
 */
export async function flaggedConversations(campusId: string, caseId: string) {
  const c = await prisma.case.findFirst({
    // Only while the case is active: once it is resolved or a false positive, the conversation is closed to counselors.
    where: { id: caseId, campusId, status: { in: ["OPEN", "ACKNOWLEDGED"] } },
    select: { id: true, studentId: true, student: { select: { name: true } }, triggerMessage: { select: { conversationId: true } } },
  });
  if (!c) return null;
  const convos = await prisma.conversation.findMany({
    where: {
      studentId: c.studentId,
      OR: [
        { riskFlagged: true },
        { currentRisk: { in: ["MEDIUM", "HIGH"] } },
        ...(c.triggerMessage ? [{ id: c.triggerMessage.conversationId }] : []),
      ],
    },
    orderBy: { lastMessageAt: "desc" },
    select: {
      id: true, title: true, currentRisk: true, createdAt: true, lastMessageAt: true, deletedAt: true,
      messages: { orderBy: { createdAt: "asc" }, select: { id: true, sender: true, content: true, riskLevel: true, createdAt: true } },
    },
  });
  return {
    caseId: c.id,
    studentId: c.studentId,
    studentName: c.student.name,
    conversations: convos.map((v) => ({
      ...v,
      title: v.title ? safeDecrypt(v.title) : null,
      messages: v.messages.map((m) => ({ ...m, content: safeDecrypt(m.content) })),
    })),
  };
}

/** The dashboard numbers of a campus. */
export async function campusStats(campusId: string) {
  const since30 = new Date(Date.now() - 30 * 86_400_000);
  const since28 = new Date(Date.now() - 28 * 86_400_000);
  const since7 = new Date(Date.now() - 7 * 86_400_000);
  const [open, acked, recentCases, declining, mood] = await Promise.all([
    prisma.case.count({ where: { campusId, status: { in: ACTIVE } } }),
    prisma.case.findMany({ where: { campusId, acknowledgedAt: { not: null }, openedAt: { gte: since30 } }, select: { openedAt: true, acknowledgedAt: true } }),
    prisma.case.findMany({ where: { campusId, openedAt: { gte: since28 } }, select: { openedAt: true } }),
    decliningStudents(campusId),
    prisma.moodRecord.aggregate({ where: { createdAt: { gte: since7 }, student: { campusId } }, _avg: { wellnessScore: true } }),
  ]);
  const ackMinutes = acked.length ? Math.round(acked.reduce((s, c) => s + (+c.acknowledgedAt! - +c.openedAt), 0) / acked.length / 60_000) : null;
  const weeks = [3, 2, 1, 0].map((w) => {
    const from = Date.now() - (w + 1) * 7 * 86_400_000;
    const to = Date.now() - w * 7 * 86_400_000;
    return recentCases.filter((c) => +c.openedAt >= from && +c.openedAt < to).length;
  });
  return { open, ackMinutes, weeks, declining, avgWellness: mood._avg.wellnessScore ? Math.round(mood._avg.wellnessScore * 10) / 10 : null };
}

/** Active students of the campus whose latest background summary shows a declining mood. */
async function decliningStudents(campusId: string) {
  const students = await prisma.user.findMany({
    where: { role: "STUDENT", status: "ACTIVE", campusId },
    select: { contextCards: { orderBy: { version: "desc" }, take: 1, select: { trend: true } } },
  });
  return students.filter((s) => s.contextCards[0]?.trend === "DECLINING").length;
}
