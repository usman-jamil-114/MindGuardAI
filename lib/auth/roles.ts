// File 5 — lib/auth/roles.ts
// What it does: one place that says where each role lands after login, which account statuses may never log in,
// and the message shown for each of them.

import type { Role, UserStatus } from "@/lib/db/generated/prisma/enums";

/** Home page for each role after login. */
export const ROLE_HOME: Record<Role, string> = {
  STUDENT: "/chat",
  COUNSELOR: "/counselor",
  ADMIN: "/admin",
};

/** Statuses that may never hold a session. */
export const BLOCKED_STATUSES: readonly UserStatus[] = ["PENDING_APPROVAL", "REJECTED"];

/** The message for each blocked status (used by the login error and by the /pending page). */
export const BLOCKED_MESSAGE: Partial<Record<UserStatus, string>> = {
  PENDING_APPROVAL: "Your counselor account is waiting for admin approval.",
  REJECTED: "This counselor registration was not approved.",
};
