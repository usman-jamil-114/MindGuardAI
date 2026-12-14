// File 31 — lib/auth/student-details.ts
// What it does: checks the study details (term, year, program, roll number) and the consents of a student, and saves them.
// The register action (File 14) and the onboarding action (File 15) both use it, so both apply the same rules.

import "server-only";
import { prisma } from "@/lib/db";
import { CONSENT_TYPES, REQUIRED_CONSENTS, type ConsentType } from "./consents";

export type StudentDetails = { term: "FA" | "SP"; year: number; program: string; rollNo: string; consents: ConsentType[] };

/** Checks the form values. Returns the clean details, or the first problem as a message. */
export function checkStudentDetails(input: {
  term?: string;
  year?: string | number;
  program?: string;
  rollNo?: string;
  consents?: string[];
}): { ok: true; data: StudentDetails } | { ok: false; error: string } {
  const term = input.term ?? "";
  const year = Number(input.year);
  const program = (input.program ?? "").trim().toUpperCase();
  const rollNo = (input.rollNo ?? "").trim();
  const consents = (input.consents ?? []).filter((c): c is ConsentType => (CONSENT_TYPES as readonly string[]).includes(c));

  if (term !== "FA" && term !== "SP") return { ok: false, error: "Choose your intake term." };
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return { ok: false, error: "Enter a valid intake year, for example 2023." };
  if (!/^[A-Z]{2,6}$/.test(program)) return { ok: false, error: "Program must be 2 to 6 letters, for example BSE." };
  if (!/^\d{3,4}$/.test(rollNo)) return { ok: false, error: "Roll number must be 3 or 4 digits, for example 044." };
  if (!REQUIRED_CONSENTS.every((c) => consents.includes(c))) return { ok: false, error: "Please accept the three required consents to continue." };
  return { ok: true, data: { term, year, program, rollNo, consents } };
}

/** The two database writes that save a student's details and consents (one row per consent, granted or not). */
export function saveStudentDetails(userId: string, d: StudentDetails) {
  return [
    prisma.studentProfile.upsert({
      where: { userId },
      update: { term: d.term, year: d.year, program: d.program, rollNo: d.rollNo },
      create: { userId, term: d.term, year: d.year, program: d.program, rollNo: d.rollNo },
    }),
    prisma.consent.createMany({
      data: CONSENT_TYPES.map((type) => ({ userId, type, granted: d.consents.includes(type) })),
    }),
  ] as const;
}
