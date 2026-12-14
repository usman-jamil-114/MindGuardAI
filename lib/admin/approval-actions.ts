// File 16 — lib/admin/approval-actions.ts
// What it does: the server action behind the Approve and Reject buttons. An admin approves or rejects a counselor who is
// waiting, and the counselor is told by email.

"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireRole } from "@/lib/auth/session";
import { sendEmail } from "@/lib/mail";

/** An admin approves or rejects one waiting counselor; the counselor gets an email with the result. */
export async function decideCounselor(formData: FormData) {
  const admin = await requireRole(["ADMIN"]); // a server action is a public address: always check who is calling

  const userId = String(formData.get("userId") ?? "");
  const decision = formData.get("decision") === "approve" ? "approve" : "reject";

  const counselor = await prisma.user.findFirst({
    where: { id: userId, role: "COUNSELOR", status: "PENDING_APPROVAL" },
    select: { id: true, email: true, name: true },
  });
  if (!counselor) return;

  if (decision === "approve") {
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { status: "ACTIVE" } }),
      prisma.counselorProfile.upsert({ where: { userId }, update: { approvedById: admin.id, approvedAt: new Date() }, create: { userId, approvedById: admin.id, approvedAt: new Date() } }),
    ]);
  } else {
    await prisma.user.update({ where: { id: userId }, data: { status: "REJECTED" } });
    await prisma.session.deleteMany({ where: { userId } }); // a rejected counselor is logged out everywhere
  }
  await audit({ actorId: admin.id, action: decision === "approve" ? "COUNSELOR_APPROVED" : "COUNSELOR_REJECTED", targetType: "User", targetId: userId });

  // The status is already saved. If the email fails, we only log it and carry on.
  try {
    await sendEmail({
      to: counselor.email,
      subject: decision === "approve" ? "Your MindGuard counselor account is approved" : "Your MindGuard counselor registration",
      text:
        decision === "approve"
          ? `Hi ${counselor.name}, your counselor account is approved. Log in at ${process.env.BETTER_AUTH_URL ?? ""}/login.`
          : `Hi ${counselor.name}, an admin did not approve your counselor registration. Contact your campus counseling office if you think this is a mistake.`,
    });
  } catch (error) {
    console.error("Could not send the approval email:", error);
  }

  revalidatePath("/admin/approvals");
  revalidatePath("/admin");
}
