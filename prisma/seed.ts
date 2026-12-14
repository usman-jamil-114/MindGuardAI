// File 3 — prisma/seed.ts
// What it does: fills a fresh database with the first data the app needs: the campus, the allowed university email
// domains, the first admin account, the emergency helpline and guidance texts, and version 1 of the agent prompts.
// Safe to run more than once. Run it with: npx prisma db seed

import "dotenv/config";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { prisma } from "../lib/db";
import { PROMPTS_V1 } from "./seed-prompts";

// The only email domains that may register.
const UNIVERSITY_DOMAINS = ["cuilahore.edu.pk"];

/** Creates the campus, domains, admin, helpline and guidance records, and prompt version 1 (each only if it does not exist yet). */
async function main() {
  // 1. Campus and allowed email domains
  const campus = await prisma.campus.upsert({
    where: { code: "LHR" },
    update: {},
    create: { name: "COMSATS University Islamabad, Lahore Campus", code: "LHR" },
  });

  for (const domain of UNIVERSITY_DOMAINS) {
    await prisma.emailDomain.upsert({
      where: { domain },
      update: {},
      create: { domain, campusId: campus.id },
    });
  }

  // 2. First admin. The login details come from .env.
  const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@cuilahore.edu.pk").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "admin1234";
  const name = process.env.SEED_ADMIN_NAME ?? "System Admin";

  const existing = await prisma.user.findUnique({ where: { email } });
  if (!existing) {
    const id = randomUUID();
    await prisma.user.create({
      data: {
        id,
        email,
        name,
        emailVerified: true,
        role: "ADMIN",
        status: "ACTIVE",
        campusId: campus.id,
        accounts: {
          create: {
            id: randomUUID(),
            accountId: id,
            providerId: "credential",
            password: await hashPassword(password),
          },
        },
      },
    });
    console.log(`Created admin ${email}`);
  } else {
    console.log(`Admin ${email} already exists`);
  }

  // 3. Knowledge records. Helpline numbers live ONLY here .
  //    The university must add its counseling centre numbers before real use.
  const knowledge = [
    {
      id: "seed-helpline-1122",
      type: "HELPLINE" as const,
      title: "Rescue 1122 (Punjab Emergency Service)",
      body: "Call if you or someone near you is in immediate danger.",
      phone: "1122",
      sortOrder: 0,
    },
    {
      id: "seed-guidance-now",
      type: "GUIDANCE" as const,
      title: "If you feel unsafe right now",
      body:
        "Move to a place where other people are around. Call Rescue 1122 or someone you trust. " +
        "Put distance between yourself and anything you could use to hurt yourself.",
      phone: null,
      sortOrder: 1,
    },
    {
      id: "seed-crisis-protocol",
      type: "CRISIS_PROTOCOL" as const,
      title: "Crisis protocol for all agents",
      body:
        "Direct signs: intent or plan to self-harm or end one's life, goodbye messages, giving things away, recent attempt. " +
        "Indirect signs: hopelessness, feeling like a burden, feeling trapped, sudden calm after distress, withdrawal. " +
        "Any direct sign is HIGH. Strong indirect signs without a plan are MEDIUM. When unsure, choose the higher level.",
      phone: null,
      sortOrder: 0,
    },
    {
      id: "seed-cultural-guide",
      type: "CULTURAL" as const,
      title: "Cultural guide (Pakistani university students)",
      body:
        "Students may describe distress through family pressure, exams, CGPA, hostel life, finances or marriage expectations. " +
        "Many mix English with Roman Urdu. Respect faith-based coping when the student brings it up. " +
        "Avoid stigmatising words such as 'pagal'. Never suggest the student is weak or ungrateful.",
      phone: null,
      sortOrder: 0,
    },
  ];
  for (const k of knowledge) {
    await prisma.knowledgeRecord.upsert({ where: { id: k.id }, update: {}, create: { ...k, language: "EN" } });
  }

  // 4. Prompt version 1 for each agent, active
  for (const [agent, content] of Object.entries(PROMPTS_V1)) {
    const a = agent as keyof typeof PROMPTS_V1;
    const found = await prisma.promptVersion.findUnique({ where: { agent_version: { agent: a, version: 1 } } });
    if (!found) {
      await prisma.promptVersion.create({ data: { agent: a, version: 1, content, notes: "Initial version", isActive: true } });
    }
  }

}

main().finally(() => prisma.$disconnect());
