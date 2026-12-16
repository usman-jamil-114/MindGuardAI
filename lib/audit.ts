// Writes one line to the audit log (who did what to whom).

import "server-only";
import { prisma } from "@/lib/db";
import type { AuditAction } from "@/lib/db/generated/prisma/enums";
import type { Prisma } from "@/lib/db/generated/prisma/client";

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
