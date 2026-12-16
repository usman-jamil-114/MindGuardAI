// The list of things each role may do (permissions) and the check that every server action runs first.

import "server-only";
import type { Role } from "@/lib/db/generated/prisma/enums";

export const PERMISSIONS = {
  "case:update": ["COUNSELOR"],
  "oncall:self": ["COUNSELOR"],
  "oncall:assign": ["ADMIN"],
  "counselor:approve": ["ADMIN"],
  "content:manage": ["ADMIN"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export class ForbiddenError extends Error {
  constructor(permission: Permission) {
    super(`Not allowed: ${permission}`);
    this.name = "ForbiddenError";
  }
}

export function can(user: { role: Role; status: string }, permission: Permission): boolean {
  return user.status === "ACTIVE" && (PERMISSIONS[permission] as readonly Role[]).includes(user.role);
}

export function authorize(user: { role: Role; status: string }, permission: Permission): void {
  if (!can(user, permission)) throw new ForbiddenError(permission);
}
