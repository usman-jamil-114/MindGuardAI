// File 129 — prisma/seed-demo.ts
// What it does: adds the demo accounts of the project team (two students and two counselors) so the app can be tried
// at once. They are ACTIVE and already verified; counselors are approved. The passwords are simple on purpose: change
// them after the first login. Safe to run more than once (an existing email is skipped; an existing Google account only gets a password added).
// Run it with: npx tsx prisma/seed-demo.ts

import "dotenv/config";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { prisma } from "../lib/db";

const STUDENTS = [
  { email: "fa23-bse-044@cuilahore.edu.pk", name: "Danish Umar Saleem", password: "danish1234", rollNo: "044" },
  { email: "fa23-bse-184@cuilahore.edu.pk", name: "Talha Sadiq", password: "talha1234", rollNo: "184" },
];
const COUNSELORS = [
  { email: "saleem@cuilahore.edu.pk", name: "Saleem", password: "saleem1234" },
  { email: "sadiq@cuilahore.edu.pk", name: "Sadiq", password: "sadiq1234" },
];

/** Creates one verified, active account with a password (and the profile that goes with its role). */
async function createUser(u: { email: string; name: string; password: string; rollNo?: string }, role: "STUDENT" | "COUNSELOR", campusId: string, adminId: string | null) {
  const existing = await prisma.user.findUnique({ where: { email: u.email }, select: { id: true } });
  if (existing) {
    // A person who first signed in with Google has no password yet: add one, so both ways of logging in work.
    const hasPassword = await prisma.account.findFirst({ where: { userId: existing.id, providerId: "credential" } });
    if (!hasPassword) {
      await prisma.account.create({ data: { id: randomUUID(), accountId: existing.id, providerId: "credential", userId: existing.id, password: await hashPassword(u.password) } });
      console.log(`Added a password to ${u.email}`);
    } else console.log(`Skipped ${u.email} (already exists)`);
    return;
  }
  const id = randomUUID();
  await prisma.user.create({
    data: {
      id,
      email: u.email,
      name: u.name,
      role,
      status: "ACTIVE",
      emailVerified: true,
      campusId,
      accounts: { create: { id: randomUUID(), accountId: id, providerId: "credential", password: await hashPassword(u.password) } },
      ...(role === "STUDENT"
        ? { studentProfile: { create: { term: "FA", year: 2023, program: "BSE", rollNo: u.rollNo } } }
        : { counselorProfile: { create: { approvedById: adminId, approvedAt: new Date() } } }),
    },
  });
  if (role === "STUDENT") {
    // The three required consents and the optional research one are all accepted.
    for (const type of ["TERMS", "DATA_PROCESSING", "CRISIS_ESCALATION", "RESEARCH"] as const) {
      await prisma.consent.create({ data: { userId: id, type, granted: true } });
    }
  }
  console.log(`Created ${role.toLowerCase()} ${u.email}`);
}

/** Adds all demo accounts. */
async function main() {
  const campus = await prisma.campus.findUniqueOrThrow({ where: { code: "LHR" } });
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" }, select: { id: true } });
  for (const s of STUDENTS) await createUser(s, "STUDENT", campus.id, null);
  for (const c of COUNSELORS) await createUser(c, "COUNSELOR", campus.id, admin?.id ?? null);
}

main().finally(() => prisma.$disconnect());
