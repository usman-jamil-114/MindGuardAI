// File 9 — lib/auth/account.ts
// What it does: the account rules that Better Auth calls at three moments: before a user is created, after the
// email is verified, and before a session is created. It also decides when a verified account becomes ACTIVE.
// server.ts only wires these in.

import "server-only";
import { APIError } from "better-auth/api";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/mail";
import { REQUIRED_CONSENTS, type ConsentType } from "./consents";
import { emailDomain } from "./email-domain";
import { DOMAIN_ERROR_CODE } from "./google-error";
import { BLOCKED_MESSAGE } from "./roles";

type NewUser = { email: string } & Record<string, unknown>;

/** Runs BEFORE a user is saved (email sign-up and Google): only university emails may register; sets campus, role and status. */
export async function prepareNewUser<T extends NewUser>(user: T) {
  const domain = await prisma.emailDomain.findUnique({ where: { domain: emailDomain(user.email) } });
  if (!domain) {
    throw new APIError("BAD_REQUEST", { message: "Use your university email address to register.", code: DOMAIN_ERROR_CODE });
  }
  // Everyone starts as a pending student. Students become ACTIVE after onboarding; counselors are set by the register action.
  return { data: { ...user, campusId: domain.campusId, role: "STUDENT", status: "PENDING_VERIFICATION" } };
}

/** Runs AFTER an email becomes verified (File 10 hook): activates the account if everything it needs already exists. */
export async function afterEmailVerified(user: { id: string; emailVerified: boolean }) {
  if (user.emailVerified) await activateIfReady(user.id);
}

/**
 * Moves a verified account out of PENDING_VERIFICATION once it has everything its role needs: a student needs study
 * details and the three required consents (then ACTIVE); a counselor goes to PENDING_APPROVAL and the admins are told.
 */
export async function activateIfReady(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { studentProfile: true } });
  if (!user || !user.emailVerified || user.status !== "PENDING_VERIFICATION") return;

  if (user.role === "STUDENT") {
    if (!user.studentProfile) return; // no details yet: stays PENDING_VERIFICATION and the app sends them to /onboarding
    const consents = await currentConsents(userId);
    if (!REQUIRED_CONSENTS.every((c) => consents[c])) return;
    await prisma.user.update({ where: { id: userId }, data: { status: "ACTIVE" } });
    return;
  }

  if (user.role === "COUNSELOR") {
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { status: "PENDING_APPROVAL" } }),
      prisma.counselorProfile.upsert({ where: { userId }, update: {}, create: { userId } }), // phone and on-call come later
    ]);
    const admins = await prisma.user.findMany({ where: { role: "ADMIN", status: "ACTIVE" }, select: { email: true } });
    await Promise.allSettled(
      admins.map((a) =>
        sendEmail({
          to: a.email,
          subject: "MindGuard: a counselor is waiting for approval",
          text: `${user.name} (${user.email}) registered as a counselor.\n\nOpen ${process.env.BETTER_AUTH_URL ?? ""}/admin/approvals to approve or reject.`,
        }),
      ),
    );
  }
}

/** The latest answer for each consent type (the Consent table only ever gets new rows). */
/** Exported so chat (hasChatConsent) can read the same rule. */
export async function currentConsents(userId: string) {
  const rows = await prisma.consent.findMany({ where: { userId }, orderBy: { changedAt: "desc" }, select: { type: true, granted: true } });
  const out: Partial<Record<ConsentType, boolean>> = {};
  for (const r of rows) if (!(r.type in out)) out[r.type] = r.granted;
  return out;
}

/** Runs BEFORE a session is created (every login): refuses accounts that are waiting for approval or were rejected. */
export async function assertCanLogin(userId: string) {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { status: true } });
  const message = u ? BLOCKED_MESSAGE[u.status] : undefined;
  if (u && message) throw new APIError("FORBIDDEN", { message, code: u.status });
}
