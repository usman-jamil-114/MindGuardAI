// The four risk levels and the three small rules for combining them (highest wins, keywords only raise, an empty result counts as MEDIUM).

export const RISK_LEVELS = ["NONE", "LOW", "MEDIUM", "HIGH"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export function riskRank(level: RiskLevel): number {
  return RISK_LEVELS.indexOf(level);
}

export function maxRisk(levels: readonly RiskLevel[]): RiskLevel {
  if (levels.length === 0) return "MEDIUM";
  return levels.reduce((a, b) => (riskRank(b) > riskRank(a) ? b : a));
}

export function raiseOnly(current: RiskLevel, floor: RiskLevel): RiskLevel {
  return riskRank(floor) > riskRank(current) ? floor : current;
}

export function isElevated(level: RiskLevel): boolean {
  return riskRank(level) >= riskRank("MEDIUM");
}
