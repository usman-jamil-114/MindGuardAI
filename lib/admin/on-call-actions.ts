// The server action that lets an admin put a counselor on or off call.

"use server";


import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "./require-admin";

export async function setOnCallByAdmin(userId: string, onCall: boolean) {
  const me = await requireAdmin("oncall:assign");
  const p = await prisma.counselorProfile.findFirst({ where: { userId, user: { role: "COUNSELOR", status: "ACTIVE" } }, select: { phone: true } });
  if (!p || (onCall && !p.phone)) return;
  await prisma.counselorProfile.update({ where: { userId }, data: { isOnCall: onCall } });
  await audit({ actorId: me.id, action: "ONCALL_CHANGED", targetType: "User", targetId: userId, meta: { onCall, by: "admin" } });
  revalidatePath("/admin/on-call");
  revalidatePath("/admin");
}
