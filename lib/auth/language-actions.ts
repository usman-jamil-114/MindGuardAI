// The server action that saves the language MindGuard replies in (English or Roman Urdu).

"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "./session";

export async function setReplyLanguage(language: string): Promise<{ ok: boolean }> {
  if (language !== "EN" && language !== "ROMAN_UR") return { ok: false };
  const user = await requireRole(["STUDENT"]);
  const r = await prisma.studentProfile.updateMany({ where: { userId: user.id }, data: { language } });
  revalidatePath("/account");
  return { ok: r.count > 0 };
}
