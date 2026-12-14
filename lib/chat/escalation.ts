// File 88 — lib/chat/escalation.ts
// What it does: turns a HIGH-risk message into a case and alerts every on-call counselor of the student's campus. The
// alert appears in the counselor's app at once; the email goes out afterwards (up to 3 tries). A student has at most one
// active case: a second HIGH message reuses it and alerts the counselors again. If nobody is on call, the admins are told.

import "server-only";
import { prisma } from "@/lib/db";
import { Prisma } from "@/lib/db/generated/prisma/client";
import { sendEmail } from "@/lib/mail";

/** The address used in alert emails. */
const APP_URL = () => process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

/** What escalate() reports back (used by tests and logs). */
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

/** Tells every active admin (in the app and by email). */
async function notifyAdmins(title: string, body: string, link: string) {
  const admins = await prisma.user.findMany({ where: { role: "ADMIN", status: "ACTIVE" }, select: { id: true, email: true } });
  if (!admins.length) return;
  await prisma.notification.createMany({ data: admins.map((a) => ({ userId: a.id, type: "ADMIN_WARNING", title, body, link })) });
  await Promise.allSettled(admins.map((a) => sendEmail({ to: a.email, subject: `MindGuard: ${title}`, text: `${body}\n\n${APP_URL()}${link}` })));
}

/**
 * Opens (or reuses) the student's active case and alerts the on-call counselors of the campus.
 * Returns the result and a `deliver` function that sends the emails; the caller runs it after the response is sent.
 */
export async function escalate(input: EscalationInput): Promise<{ result: EscalationResult; deliver: () => Promise<void> }> {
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

  /** Alerts every on-call counselor of the campus: in the app now, by email afterwards. */
  async function alertOnCall(id: string, created: boolean): Promise<{ result: EscalationResult; deliver: () => Promise<void> }> {
    const counselors = await prisma.user.findMany({
      where: { role: "COUNSELOR", status: "ACTIVE", campusId, counselorProfile: { isOnCall: true } },
      select: { id: true, email: true, name: true },
    });
    const link = `/counselor/cases/${id}`;
    const campusName = student.campus?.name ?? "your campus";
    const title = created ? "High-risk case" : "New high-risk message in an active case";

    if (counselors.length === 0) {
      return {
        result: { caseId: id, created, counselorsAlerted: 0 },
        deliver: () =>
          notifyAdmins(
            "No counselor on call for a high-risk case",
            `A high-risk ${created ? "case opened" : "message arrived in an active case"} at ${campusName}, but no counselor is on call there.`,
            "/admin/on-call",
          ),
      };
    }

    // In-app alert: delivered as soon as the row exists. The email alert starts as QUEUED.
    const now = new Date();
    const alertRows = await prisma.$transaction([
      prisma.notification.createMany({ data: counselors.map((c) => ({ userId: c.id, type: "CASE_ALERT", title, body: `${student.name} (${reg}) needs attention.`, link })) }),
      prisma.alert.createManyAndReturn({
        data: counselors.flatMap((c) => [
          { caseId: id, counselorId: c.id, channel: "IN_APP" as const, status: "DELIVERED" as const, attempts: 1, sentAt: now, deliveredAt: now },
          { caseId: id, counselorId: c.id, channel: "EMAIL" as const, status: "QUEUED" as const },
        ]),
        select: { id: true, channel: true },
      }),
    ]);
    const emailIds = alertRows[1].filter((a) => a.channel === "EMAIL").map((a) => a.id);

    /** Sends the queued emails of this message (3 tries each). A failure is saved and the admins are told. */
    const deliver = async () => {
      const emailAlerts = await prisma.alert.findMany({ where: { id: { in: emailIds }, status: "QUEUED" }, include: { counselor: { select: { email: true, name: true } } } });
      for (const a of emailAlerts) {
        let lastError = "";
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            await sendEmail({
              to: a.counselor.email,
              subject: created ? "MindGuard: high-risk case on your campus" : "MindGuard: another high-risk message in an active case",
              text: `Hi ${a.counselor.name},\n\n${student.name} (${reg}) at ${campusName} ${created ? "may be at high risk" : "sent another high-risk message while their case is active"}.\nWarning signs: ${warningSigns.join(", ") || "see case"}.\n\nOpen the case: ${APP_URL()}${link}\n\nYou are receiving this because you are on call.`,
            });
            await prisma.alert.update({ where: { id: a.id }, data: { status: "SENT", attempts: attempt, sentAt: new Date(), lastError: null } });
            lastError = "";
            break;
          } catch (e) {
            lastError = (e as Error).message;
            await prisma.alert.update({ where: { id: a.id }, data: { attempts: attempt, lastError } });
            await new Promise((r) => setTimeout(r, 500 * attempt));
          }
        }
        if (lastError) {
          await prisma.alert.update({ where: { id: a.id }, data: { status: "FAILED" } });
          await notifyAdmins("An alert failed to send", `The email alert to ${a.counselor.name} for a high-risk case failed: ${lastError}`, "/admin");
        }
      }
    };

    return { result: { caseId: id, created, counselorsAlerted: counselors.length }, deliver };
  }
}
