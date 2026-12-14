// File 90 — lib/auth/consent-actions.ts
// What it does: the server action behind the consent switches on the Account page. A change is a new row in the
// append-only Consent table. Withdrawing a required consent pauses the chat.

"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { CONSENT_TYPES, type ConsentType } from "./consents";
import { requireRole } from "./session";

/** A student gives back or withdraws one consent. */
export async function setConsent(type: string, granted: boolean): Promise<{ ok: boolean }> {
  const user = await requireRole(["STUDENT"]);
  if (!(CONSENT_TYPES as readonly string[]).includes(type)) return { ok: false };
  await prisma.consent.create({ data: { userId: user.id, type: type as ConsentType, granted: Boolean(granted) } });
  revalidatePath("/account");
  revalidatePath("/chat", "layout");
  return { ok: true };
}
