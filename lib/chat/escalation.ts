// Turns a HIGH-risk message into a case and alerts every on-call counselor of the student's campus.

import "server-only";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/lib/db/generated/prisma/client";
import type { CaseStatus } from "@/lib/db/generated/prisma/enums";

export interface EscalationInput {
  studentId: string;
  triggerMessageId: string;
  warningSigns: string[];
  summary: Record<string, unknown>;
}

const ACTIVE: CaseStatus[] = ["OPEN", "ACKNOWLEDGED"];

function findActiveCase(studentId: string) {
  return prisma.case.findFirst({ where: { studentId, status: { in: ACTIVE } }, select: { id: true } });
}

async function openCase(input: EscalationInput, campusId: string) {
  const existing = await findActiveCase(input.studentId);
  if (existing) return { id: existing.id, isNew: false };

  const card = await prisma.contextCard.findFirst({ where: { studentId: input.studentId }, orderBy: { version: "desc" }, select: { content: true } });
  const summary = { riskLevel: "HIGH", warningSigns: input.warningSigns, contextCard: card?.content ?? null, ...input.summary };

  try {
    const created = await prisma.case.create({
      data: {
        studentId: input.studentId,
        campusId,
        riskLevel: "HIGH",
        warningSigns: input.warningSigns,
        triggerMessageId: input.triggerMessageId,
        summary: summary as Prisma.InputJsonValue,
      },
      select: { id: true },
    });
    return { id: created.id, isNew: true };
  } catch (error) {
    const again = await findActiveCase(input.studentId);
    if (again) return { id: again.id, isNew: false };
    throw error;
  }
}

async function notify(userIds: string[], type: string, title: string, body: string, link: string) {
  await prisma.notification.createMany({ data: userIds.map((userId) => ({ userId, type, title, body, link })) });
}

export async function escalate(input: EscalationInput) {
  const student = await prisma.user.findUniqueOrThrow({
    where: { id: input.studentId },
    select: { name: true, campusId: true, campus: { select: { name: true } }, studentProfile: { select: { term: true, year: true, program: true, rollNo: true } } },
  });
  const campusId = student.campusId!;
  const caseRow = await openCase(input, campusId);

  const counselors = await prisma.user.findMany({
    where: { role: "COUNSELOR", status: "ACTIVE", campusId, counselorProfile: { isOnCall: true } },
    select: { id: true },
  });

  if (counselors.length === 0) {
    const admins = await prisma.user.findMany({ where: { role: "ADMIN", status: "ACTIVE" }, select: { id: true } });
    const what = caseRow.isNew ? "case opened" : "message arrived in an active case";
    await notify(
      admins.map((a) => a.id),
      "ADMIN_WARNING",
      "No counselor on call for a high-risk case",
      `A high-risk ${what} at ${student.campus?.name ?? "your campus"}, but no counselor is on call there.`,
      "/admin/on-call",
    );
    return;
  }

  const p = student.studentProfile;
  const reg = p?.term && p.year ? `${p.term}${String(p.year).slice(2)}-${p.program}-${p.rollNo}` : "registration not set";
  const counselorIds = counselors.map((c) => c.id);

  await notify(counselorIds, "CASE_ALERT", caseRow.isNew ? "High-risk case" : "New high-risk message in an active case", `${student.name} (${reg}) needs attention.`, `/counselor/cases/${caseRow.id}`);
  await prisma.alert.createMany({
    data: counselorIds.map((counselorId) => ({ caseId: caseRow.id, counselorId, channel: "IN_APP" as const, status: "DELIVERED" as const, deliveredAt: new Date() })),
  });
}
