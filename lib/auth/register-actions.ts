// The server actions behind the register wizard. previewEmail checks the email domain and reads the study details out of it; registerAction creates the account (and, for students, saves the study details and consents).

"use server";

import { headers } from "next/headers";
import { APIError } from "better-auth/api";
import { prisma } from "@/lib/db";
import { emailDomain } from "./email-domain";
import { passwordProblem } from "./password-rule";
import { auth } from "./server";
import { parseStudentEmail } from "./student-email";
import { checkStudentDetails, saveStudentDetails } from "./student-details";

export type RegisterState = { ok: boolean; error?: string; fieldErrors?: Record<string, string>; email?: string };

export async function previewEmail(email: string) {
  const domain = await prisma.emailDomain.findUnique({
    where: { domain: emailDomain(email) },
    include: { campus: { select: { name: true } } },
  });
  return { allowed: !!domain, campus: domain?.campus.name ?? null, parsed: parseStudentEmail(email) };
}

export async function registerAction(input: {
  role: string;
  name: string;
  email: string;
  password: string;
  term?: string;
  year?: string;
  program?: string;
  rollNo?: string;
  consents?: string[];
}): Promise<RegisterState> {
  const role = input.role === "COUNSELOR" ? "COUNSELOR" : "STUDENT";
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Enter your full name";
  if (!/^\S+@\S+\.\S+$/.test(email)) fieldErrors.email = "Enter a valid email";
  const badPassword = passwordProblem(input.password);
  if (badPassword) fieldErrors.password = badPassword;
  if (Object.keys(fieldErrors).length > 0) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };

  const details = role === "STUDENT" ? checkStudentDetails(input) : null;
  if (details && !details.ok) return { ok: false, error: details.error };

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return { ok: false, error: "An account with this email already exists. Log in instead.", fieldErrors: { email: "Already registered" } };

  let userId: string;
  try {
    const res = await auth.api.signUpEmail({ body: { email, password: input.password, name }, headers: await headers() });
    userId = res.user.id;
  } catch (e) {
    if (e instanceof APIError) return { ok: false, error: e.message };
    throw e;
  }

  if (details?.ok) await prisma.$transaction([...saveStudentDetails(userId, details.data)]);
  else await prisma.user.update({ where: { id: userId }, data: { role: "COUNSELOR" } });

  return { ok: true, email };
}
