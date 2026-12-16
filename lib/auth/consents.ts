// The four consents a student gives (three required, one optional).

export const CONSENT_TYPES = ["TERMS", "DATA_PROCESSING", "CRISIS_ESCALATION", "RESEARCH"] as const;
export type ConsentType = (typeof CONSENT_TYPES)[number];

export const CONSENTS: Record<ConsentType, { required: boolean }> = {
  TERMS: { required: true },
  DATA_PROCESSING: { required: true },
  CRISIS_ESCALATION: { required: true },
  RESEARCH: { required: false },
};

export const REQUIRED_CONSENTS = CONSENT_TYPES.filter((c) => CONSENTS[c].required);
