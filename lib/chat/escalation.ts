// File 88 — lib/chat/escalation.ts
// What it does: turns a HIGH-risk message into a case and alerts every on-call counselor of the student's campus. The
// alert appears in the counselor's app at once (in-app only, no email). A student has at most one active case: a second
// HIGH message reuses it and alerts the counselors again. If nobody is on call, the admins are told in the app.

import "server-only";
import { prisma } from "@/lib/db";
import { Prisma } from "@/lib/db/generated/prisma/client";

/** What escalate() reports back. */
export interface EscalationResult {
  caseId: string;
  created: boolean;
  counselorsAlerted: number;
}

/** What the crisis agent found, in the shape the case needs. */
export interface EscalationInput {
  studentId: string;
  triggerMessageId: string;
  warningSigns: string[];
  summary: Record<string, unknown>;
}

/** Tells every active admin, in the app. */
async function notifyAdmins(title: string, body: string, link: string) {
  const admins = await prisma.user.findMany({ where: { role: "ADMIN", status: "ACTIVE" }, select: { id: true } });
  if (!admins.length) return;
  await prisma.notification.createMany({ data: admins.map((a) => ({ userId: a.id, type: "ADMIN_WARNING", title, body, link })) });
}

/** Opens (or reuses) the student's active case and alerts the on-call counselors of the campus, in the app. */
export async function escalate(input: EscalationInput): Promise<EscalationResult> {
  const { warningSigns } = input;
  const student = await prisma.user.findUniqueOrThrow({
    where: { id: input.studentId },
    select: { id: true, name: true, campusId: true, campus: { select: { name: true } }, studentProfile: { select: { term: true, year: true, program: true, rollNo: true } } },
  });
  const campusId = student.campusId!;
  const p = student.studentProfile;
  const reg = p?.term && p.year ? `${p.term}${String(p.year).slice(2)}-${p.program}-${p.rollNo}` : "registration not set";

  const card = await prisma.contextCard.findFirst({ where: { studentId: input.studentId }, orderBy: { version: "desc" }, select: { content: true } });
  const summary = { contextCard: card?.content ?? null, ...input.summary };

  // One active case per student: reuse it when it exists.
  const existing = await prisma.case.findFirst({ where: { studentId: student.id, status: { in: ["OPEN", "ACKNOWLEDGED"] } }, select: { id: true } });
  if (existing) return alertOnCall(existing.id, false);

  let caseId: string;
  try {
    const created = await prisma.case.create({
      data: {
        studentId: student.id,
        campusId,
        riskLevel: "HIGH",
        warningSigns,
        triggerMessageId: input.triggerMessageId,
        summary: { riskLevel: "HIGH", warningSigns, ...summary } as Prisma.InputJsonValue,
      },
      select: { id: true },
    });
    caseId = created.id;
  } catch (e) {
    // Another request opened the case a moment earlier (the partial unique index refused a second one).
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const again = await prisma.case.findFirstOrThrow({ where: { studentId: student.id, status: { in: ["OPEN", "ACKNOWLEDGED"] } }, select: { id: true } });
      return alertOnCall(again.id, false);
    }
    throw e;
  }
  return alertOnCall(caseId, true);

  /** Alerts every on-call counselor of the campus in the app. If nobody is on call, the admins are told in the app. */
  async function alertOnCall(id: string, created: boolean): Promise<EscalationResult> {
    const counselors = await prisma.user.findMany({
      where: { role: "COUNSELOR", status: "ACTIVE", campusId, counselorProfile: { isOnCall: true } },
      select: { id: true },
    });
    const link = `/counselor/cases/${id}`;
    const campusName = student.campus?.name ?? "your campus";
    const title = created ? "High-risk case" : "New high-risk message in an active case";

    if (counselors.length === 0) {
      await notifyAdmins(
        "No counselor on call for a high-risk case",
        `A high-risk ${created ? "case opened" : "message arrived in an active case"} at ${campusName}, but no counselor is on call there.`,
        "/admin/on-call",
      );
      return { caseId: id, created, counselorsAlerted: 0 };
    }

    // In-app alert: delivered as soon as the row exists.
    const now = new Date();
    await prisma.$transaction([
      prisma.notification.createMany({ data: counselors.map((c) => ({ userId: c.id, type: "CASE_ALERT", title, body: `${student.name} (${reg}) needs attention.`, link })) }),
      prisma.alert.createMany({
        data: counselors.map((c) => ({ caseId: id, counselorId: c.id, channel: "IN_APP" as const, status: "DELIVERED" as const, deliveredAt: now })),
      }),
    ]);
    return { caseId: id, created, counselorsAlerted: counselors.length };
  }
}
