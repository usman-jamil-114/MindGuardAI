// File 19 — lib/ai/risk.ts
// What it does: the four risk levels and the three small rules for combining them (highest wins, keywords only raise,
// an empty result counts as MEDIUM).

export const RISK_LEVELS = ["NONE", "LOW", "MEDIUM", "HIGH"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

/** A number for each level (NONE = 0 ... HIGH = 3), so levels can be compared. */
export function riskRank(level: RiskLevel): number {
  return RISK_LEVELS.indexOf(level);
}

/** The highest of the given levels. An empty list counts as MEDIUM: a check that produced nothing is treated as failed. */
export function maxRisk(levels: readonly RiskLevel[]): RiskLevel {
  if (levels.length === 0) return "MEDIUM";
  return levels.reduce((a, b) => (riskRank(b) > riskRank(a) ? b : a));
}

/** A keyword hit may only raise the level, never lower it. */
export function raiseOnly(current: RiskLevel, floor: RiskLevel): RiskLevel {
  return riskRank(floor) > riskRank(current) ? floor : current;
}

/** True for MEDIUM or HIGH. */
export function isElevated(level: RiskLevel): boolean {
  return riskRank(level) >= riskRank("MEDIUM");
}
