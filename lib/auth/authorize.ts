// File 82 — lib/auth/authorize.ts
// What it does: the list of things each role may do (permissions) and the check that every server action runs first.
// Row-level rules (own campus, own case) are added to each database query by the caller.

import "server-only";
import type { Role } from "@/lib/db/generated/prisma/enums";

/** Permission name → the roles allowed to use it. */
export const PERMISSIONS = {
  "case:update": ["COUNSELOR"],
  "oncall:self": ["COUNSELOR"],
  "oncall:assign": ["ADMIN"],
  "counselor:approve": ["ADMIN"],
  "content:manage": ["ADMIN"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

/** Thrown when someone tries something their role does not allow. */
export class ForbiddenError extends Error {
  constructor(permission: Permission) {
    super(`Not allowed: ${permission}`);
    this.name = "ForbiddenError";
  }
}

/** True when the user is ACTIVE and their role has the permission. */
export function can(user: { role: Role; status: string }, permission: Permission): boolean {
  return user.status === "ACTIVE" && (PERMISSIONS[permission] as readonly Role[]).includes(user.role);
}

/** Like can(), but throws ForbiddenError instead of returning false. */
export function authorize(user: { role: Role; status: string }, permission: Permission): void {
  if (!can(user, permission)) throw new ForbiddenError(permission);
}
