// File 92 — lib/auth/language-actions.ts
// What it does: the server action that saves the language MindGuard replies in (English or Roman Urdu). It only changes
// the AI's replies; the screens stay in English.

"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "./session";

/** Saves the reply language on the student's profile. Any other value is refused. */
export async function setReplyLanguage(language: string): Promise<{ ok: boolean }> {
  if (language !== "EN" && language !== "ROMAN_UR") return { ok: false };
  const user = await requireRole(["STUDENT"]);
  const r = await prisma.studentProfile.updateMany({ where: { userId: user.id }, data: { language } });
  revalidatePath("/account");
  return { ok: r.count > 0 };
}
