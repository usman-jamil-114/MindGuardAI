// One place that says where each role lands after login, which account statuses may never log in, and the message shown for each of them.

import type { Role, UserStatus } from "@/lib/db/generated/prisma/enums";

export const ROLE_HOME: Record<Role, string> = {
  STUDENT: "/chat",
  COUNSELOR: "/counselor",
  ADMIN: "/admin",
};

export const BLOCKED_STATUSES: readonly UserStatus[] = ["PENDING_APPROVAL", "REJECTED"];

export const BLOCKED_MESSAGE: Partial<Record<UserStatus, string>> = {
  PENDING_APPROVAL: "Your counselor account is waiting for admin approval.",
  REJECTED: "This counselor registration was not approved.",
};
