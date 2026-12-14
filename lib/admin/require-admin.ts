// File 96 — lib/admin/require-admin.ts
// What it does: the first line of every admin action: the caller must be an ADMIN and hold the permission asked for.

import "server-only";
import { authorize } from "@/lib/auth/authorize";
import { requireRole } from "@/lib/auth/session";

export async function requireAdmin(permission: Parameters<typeof authorize>[1]) {
  const user = await requireRole(["ADMIN"]);
  authorize(user, permission);
  return user;
}
