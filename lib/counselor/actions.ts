"use server";

// File 94 — lib/counselor/actions.ts
// What it does: the server actions of the counselor: acknowledge a case, close it (resolved or false positive, with a note), and set their own phone number and on-call status. Each one checks the role, the campus and writes the audit log.

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { authorize } from "@/lib/auth/authorize";
import { requireCounselor } from "./queries";

export type ActionState = { ok: boolean; error?: string };

async function ownCase(caseId: string, campusId: string) {
  return prisma.case.findFirst({ where: { id: caseId, campusId }, select: { id: true, status: true, studentId: true } });
}

/** A counselor takes a case (OPEN to ACKNOWLEDGED). The student then sees who is handling it. */
export async function acknowledgeCase(caseId: string): Promise<ActionState> {
  const me = await requireCounselor();
  authorize(me, "case:update");
  const c = await ownCase(caseId, me.campusId);
  if (!c) return { ok: false, error: "Case not found." };
  if (c.status !== "OPEN") return { ok: false, error: "This case is no longer open." };
  await prisma.case.update({ where: { id: caseId }, data: { status: "ACKNOWLEDGED", acknowledgedAt: new Date(), acknowledgedById: me.id } });
  await audit({ actorId: me.id, action: "CASE_ACKNOWLEDGED", targetType: "Case", targetId: caseId, studentId: c.studentId });
  revalidatePath("/counselor", "layout");
  return { ok: true };
}

/** A counselor closes a case as resolved or false positive, with a note. */
export async function closeCase(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireCounselor();
  authorize(me, "case:update");
  const caseId = String(formData.get("caseId") ?? "");
  const outcome = formData.get("outcome") === "false_positive" ? "FALSE_POSITIVE" : "RESOLVED";
  const note = String(formData.get("note") ?? "")
    .trim()
    .slice(0, 2000);
  if (outcome === "RESOLVED" && note.length < 5) return { ok: false, error: "Write a short note about the outcome before resolving." };
  const c = await ownCase(caseId, me.campusId);
  if (!c) return { ok: false, error: "Case not found." };
  if (c.status !== "OPEN" && c.status !== "ACKNOWLEDGED") return { ok: false, error: "This case is already closed." };
  await prisma.case.update({
    where: { id: caseId },
    data: {
      status: outcome,
      resolvedAt: new Date(),
      outcomeNote: note || null,
      ...(c.status === "OPEN" ? { acknowledgedAt: new Date(), acknowledgedById: me.id } : {}),
    },
  });
  await audit({
    actorId: me.id,
    action: outcome === "RESOLVED" ? "CASE_RESOLVED" : "CASE_FALSE_POSITIVE",
    targetType: "Case",
    targetId: caseId,
    studentId: c.studentId,
  });
  revalidatePath("/counselor", "layout");
  return { ok: true };
}

/** Own on-call status and phone; on call needs a phone number. */
export async function updateOnCall(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireCounselor();
  authorize(me, "oncall:self");
  const phone = String(formData.get("phone") ?? "").replace(/[^\d+]/g, "");
  const onCall = formData.get("onCall") === "on";
  if (phone && !/^\+?\d{10,14}$/.test(phone)) return { ok: false, error: "Enter a valid phone number, for example +923498789189." };
  if (onCall && !phone) return { ok: false, error: "Add your phone number before going on call." };
  await prisma.counselorProfile.upsert({
    where: { userId: me.id },
    update: { phone: phone || null, isOnCall: onCall },
    create: { userId: me.id, phone: phone || null, isOnCall: onCall },
  });
  await audit({ actorId: me.id, action: "ONCALL_CHANGED", targetType: "CounselorProfile", targetId: me.id, meta: { onCall } });
  revalidatePath("/counselor", "layout");
  return { ok: true };
}
