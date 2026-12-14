// File 83 — lib/chat/deletion.ts
// What it does: decides how a student's "delete conversation" is carried out: erased for good (hard) or only hidden
// (soft). Conversations that matter for safety (flagged, linked to a case, read by a counselor, or still being
// processed) are only hidden, so a counselor can still read them while a case is active.

import { riskRank, type RiskLevel } from "@/lib/ai/risk";

/** Facts about one conversation, read inside the delete transaction (after it is locked). */
export interface DeletionFacts {
  /** Messages the student can see: STUDENT and ASSISTANT. */
  messageCount: number;
  riskFlagged: boolean;
  currentRisk: RiskLevel;
  /** Any message assessed MEDIUM or HIGH. */
  hasElevatedMessage: boolean;
  /** A counselor case was opened from a message in this conversation. */
  hasCase: boolean;
  /** A counselor has read it (CONVERSATION_READ in the audit log). */
  readByCounselor: boolean;
  /** A student message has no risk result yet: the AI check may still be running. */
  hasUnassessedStudentMessage: boolean;
  lastStudentMessageAt: Date | null;
}

/** A student message younger than this may still have an escalation or memory job running. */
export const IN_FLIGHT_WINDOW_MS = 120_000;

export type DeletionMode = "hard" | "soft";

/** soft = keep everything hidden; hard = erase the messages and the data made from them. */
export function decideDeletion(f: DeletionFacts, now: Date = new Date()): DeletionMode {
  const retain = f.riskFlagged || riskRank(f.currentRisk) >= riskRank("MEDIUM") || f.hasElevatedMessage || f.hasCase || f.readByCounselor;
  if (retain) return "soft";

  const inFlight = f.hasUnassessedStudentMessage || (f.lastStudentMessageAt !== null && now.getTime() - f.lastStudentMessageAt.getTime() < IN_FLIGHT_WINDOW_MS);
  if (inFlight) return "soft";

  return "hard";
}
