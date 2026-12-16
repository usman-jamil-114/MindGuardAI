// Decides how a student's "delete conversation" is carried out: erased for good (hard) or only hidden (soft).

import { riskRank, type RiskLevel } from "@/lib/ai/risk";

export interface DeletionFacts {
  messageCount: number;
  riskFlagged: boolean;
  currentRisk: RiskLevel;
  hasElevatedMessage: boolean;
  hasCase: boolean;
  readByCounselor: boolean;
  hasUnassessedStudentMessage: boolean;
  lastStudentMessageAt: Date | null;
}

export const IN_FLIGHT_WINDOW_MS = 120_000;

export type DeletionMode = "hard" | "soft";

export function decideDeletion(f: DeletionFacts, now: Date = new Date()): DeletionMode {
  const retain = f.riskFlagged || riskRank(f.currentRisk) >= riskRank("MEDIUM") || f.hasElevatedMessage || f.hasCase || f.readByCounselor;
  if (retain) return "soft";

  const inFlight = f.hasUnassessedStudentMessage || (f.lastStudentMessageAt !== null && now.getTime() - f.lastStudentMessageAt.getTime() < IN_FLIGHT_WINDOW_MS);
  if (inFlight) return "soft";

  return "hard";
}
