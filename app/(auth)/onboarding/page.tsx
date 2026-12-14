// File 63 — app/(auth)/onboarding/page.tsx
// What it does: the "Finish setting up" page (/onboarding) for accounts without study details (Google sign-ups).

import { redirect } from "next/navigation";
import { getTranslations } from "@/lib/messages";
import { prisma } from "@/lib/db";
import { ROLE_HOME } from "@/lib/auth/roles";
import { parseStudentEmail } from "@/lib/auth/student-email";
import { getCurrentUser } from "@/lib/auth/session";
import { OnboardingForm } from "./onboarding-form";

export const metadata = { title: "Finish setting up" };

/** For Google sign-ups (and any account missing details): role, academic details and consents. */
export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status !== "PENDING_VERIFICATION") redirect(ROLE_HOME[user.role]);
  const t = await getTranslations("auth");
  const campus = user.campusId ? await prisma.campus.findUnique({ where: { id: user.campusId }, select: { name: true } }) : null;
  const parsed = parseStudentEmail(user.email);
  return (
    <div>
      <h1 className="text-h1 font-bold text-ink">{t("onboardingTitle")}</h1>
      <p className="mt-2 text-body text-ink-soft">{t("onboardingLead")}</p>
      <div className="mt-6">
        <OnboardingForm
          campus={campus?.name ?? null}
          defaultRole={parsed ? "STUDENT" : "COUNSELOR"}
          parsed={parsed ? { term: parsed.term, year: String(parsed.year), program: parsed.program, rollNo: parsed.rollNo } : null}
        />
      </div>
    </div>
  );
}
