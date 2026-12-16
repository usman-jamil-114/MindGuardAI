// Finds out who is logged in (read fresh from the database) and guards pages by role and status.

import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import type { Role } from "@/lib/db/generated/prisma/enums";
import { BLOCKED_STATUSES, ROLE_HOME } from "./roles";
import { auth } from "./server";

export const getCurrentUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true, status: true, campusId: true },
  });
});

export async function requireRole(roles: readonly Role[]) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status === "PENDING_VERIFICATION") redirect("/onboarding");
  if (BLOCKED_STATUSES.includes(user.status)) redirect(`/pending?status=${user.status}`);
  if (!roles.includes(user.role)) redirect(ROLE_HOME[user.role]);
  return user;
}
