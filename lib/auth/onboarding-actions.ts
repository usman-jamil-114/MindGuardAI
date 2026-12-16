// The server action behind the "Finish setting up" form, for accounts that have no study details yet (for example Google sign-ups).

"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { activateIfReady } from "./account";
import { ROLE_HOME } from "./roles";
import { getCurrentUser } from "./session";
import { checkStudentDetails, saveStudentDetails } from "./student-details";

export type OnboardingState = { ok: boolean; error?: string };

export async function completeOnboarding(_prev: OnboardingState, formData: FormData): Promise<OnboardingState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status !== "PENDING_VERIFICATION") redirect(ROLE_HOME[user.role]);

  const role = formData.get("role") === "COUNSELOR" ? "COUNSELOR" : "STUDENT";

  if (role === "STUDENT") {
    const checked = checkStudentDetails({
      term: String(formData.get("term") ?? ""),
      year: String(formData.get("year") ?? ""),
      program: String(formData.get("program") ?? ""),
      rollNo: String(formData.get("rollNo") ?? ""),
      consents: formData.getAll("consents").map(String),
    });
    if (!checked.ok) return { ok: false, error: checked.error };
    await prisma.$transaction([prisma.user.update({ where: { id: user.id }, data: { role: "STUDENT" } }), ...saveStudentDetails(user.id, checked.data)]);
  } else {
    await prisma.user.update({ where: { id: user.id }, data: { role: "COUNSELOR" } });
  }

  await activateIfReady(user.id);
  const after = await prisma.user.findUnique({ where: { id: user.id }, select: { status: true, role: true } });
  if (after?.status === "PENDING_APPROVAL") redirect("/pending?status=PENDING_APPROVAL");
  redirect(ROLE_HOME[after?.role ?? "STUDENT"]);
}
