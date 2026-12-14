// File 81 — lib/audit.ts
// What it does: writes one line to the audit log (who did what to whom). The log is append-only: the app never edits or
// deletes a row. Used by case actions, admin actions, conversation delete and counselor reading.

import "server-only";
import { prisma } from "@/lib/db";
import type { AuditAction } from "@/lib/db/generated/prisma/enums";
import type { Prisma } from "@/lib/db/generated/prisma/client";

/** Adds one audit row. `studentId` is the student the action is about, when there is one. */
export async function audit(entry: {
  actorId: string | null;
  action: AuditAction;
  targetType: string;
  targetId: string;
  studentId?: string | null;
  meta?: Prisma.InputJsonValue;
}) {
  await prisma.auditLog.create({ data: { ...entry, studentId: entry.studentId ?? null } });
}
