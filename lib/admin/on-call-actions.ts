"use server";

// File 98 — lib/admin/on-call-actions.ts
// What it does: the server action that lets an admin put a counselor on or off call. Being on call needs a phone number.

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "./require-admin";

/** On-call roster. Admins can take a counselor on or off call; on call still needs a phone number. */
export async function setOnCallByAdmin(userId: string, onCall: boolean) {
  const me = await requireAdmin("oncall:assign");
  const p = await prisma.counselorProfile.findFirst({ where: { userId, user: { role: "COUNSELOR", status: "ACTIVE" } }, select: { phone: true } });
  if (!p || (onCall && !p.phone)) return;
  await prisma.counselorProfile.update({ where: { userId }, data: { isOnCall: onCall } });
  await audit({ actorId: me.id, action: "ONCALL_CHANGED", targetType: "User", targetId: userId, meta: { onCall, by: "admin" } });
  revalidatePath("/admin/on-call");
  revalidatePath("/admin");
}
