// The server action behind the consent switches on the Account page.

"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { CONSENT_TYPES, type ConsentType } from "./consents";
import { requireRole } from "./session";

export async function setConsent(type: string, granted: boolean): Promise<{ ok: boolean }> {
  const user = await requireRole(["STUDENT"]);
  if (!(CONSENT_TYPES as readonly string[]).includes(type)) return { ok: false };
  await prisma.consent.create({ data: { userId: user.id, type: type as ConsentType, granted: Boolean(granted) } });
  revalidatePath("/account");
  revalidatePath("/chat", "layout");
  return { ok: true };
}
