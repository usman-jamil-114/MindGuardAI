// File 12 — lib/auth/session.ts
// What it does: finds out who is logged in (read fresh from the database) and guards pages by role and status.

import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import type { Role } from "@/lib/db/generated/prisma/enums";
import { BLOCKED_STATUSES, ROLE_HOME } from "./roles";
import { auth } from "./server";

/** The signed-in user, read fresh from the database. Role and status are never trusted from the cookie. */
export const getCurrentUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true, status: true, campusId: true },
  });
});

/** Guards a page: sends the visitor to the right place when they do not belong here, otherwise returns the user. */
export async function requireRole(roles: readonly Role[]) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status === "PENDING_VERIFICATION") redirect("/onboarding");
  if (BLOCKED_STATUSES.includes(user.status)) redirect(`/pending?status=${user.status}`);
  if (!roles.includes(user.role)) redirect(ROLE_HOME[user.role]);
  return user;
}
