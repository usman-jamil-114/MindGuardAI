// File 89 — lib/auth/profile-actions.ts
// What it does: the server actions of the student's Account page: change the name, the phone number and the emergency
// contact. Phone numbers are saved encrypted. A counselor sees them only while the student's case is active.

"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { encrypt } from "@/lib/chat/crypto";
import { requireRole } from "./session";

/** The student's own name. MindGuard greets the student by its first word. */
export async function saveName(value: string): Promise<{ ok: boolean; error?: string }> {
  const user = await requireRole(["STUDENT"]);
  const name = String(value ?? "").replace(/\s+/g, " ").trim();
  if (name.length < 2) return { ok: false, error: "Enter your name (at least 2 letters)." };
  if (name.length > 80) return { ok: false, error: "Use 80 characters or fewer." };
  await prisma.user.update({ where: { id: user.id }, data: { name } });
  revalidatePath("/", "layout");
  return { ok: true };
}

/** The student's own phone number (saved encrypted); an empty value removes it. */
export async function savePhone(value: string): Promise<{ ok: boolean; error?: string }> {
  const user = await requireRole(["STUDENT"]);
  const phone = String(value ?? "").replace(/[^\d+]/g, "");
  if (phone && !/^\+?\d{10,14}$/.test(phone)) return { ok: false, error: "Enter a valid phone number, for example +923001234567." };
  await prisma.studentProfile.update({ where: { userId: user.id }, data: { phone: phone ? encrypt(phone) : null } });
  revalidatePath("/account");
  return { ok: true };
}

/** One emergency contact (name, relation, phone), saved encrypted. All fields empty removes it. */
export async function saveEmergencyContact(input: { name: string; relation: string; phone: string }): Promise<{ ok: boolean; error?: string }> {
  const user = await requireRole(["STUDENT"]);
  const name = String(input?.name ?? "").trim().slice(0, 80);
  const relation = String(input?.relation ?? "").trim().slice(0, 40);
  const phone = String(input?.phone ?? "").replace(/[^\d+]/g, "");
  const empty = !name && !relation && !phone;
  if (!empty) {
    if (!name) return { ok: false, error: "Enter the person's name." };
    if (!/^\+?\d{10,14}$/.test(phone)) return { ok: false, error: "Enter a valid phone number, for example +923001234567." };
  }
  await prisma.studentProfile.update({ where: { userId: user.id }, data: { emergencyContact: empty ? null : encrypt(JSON.stringify({ name, relation, phone })) } });
  revalidatePath("/account");
  return { ok: true };
}
