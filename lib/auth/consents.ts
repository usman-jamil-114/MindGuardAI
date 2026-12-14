// File 7 — lib/auth/consents.ts
// What it does: the four consents a student gives (three required, one optional). The wording shown on screen is in
// messages/en.json (consentTERMS ...). Used by the register wizard, the onboarding form and the server actions.

export const CONSENT_TYPES = ["TERMS", "DATA_PROCESSING", "CRISIS_ESCALATION", "RESEARCH"] as const;
export type ConsentType = (typeof CONSENT_TYPES)[number];

/** Three consents are required, one is optional. */
export const CONSENTS: Record<ConsentType, { required: boolean }> = {
  TERMS: { required: true },
  DATA_PROCESSING: { required: true },
  CRISIS_ESCALATION: { required: true },
  RESEARCH: { required: false },
};

/** The consent types a student must accept to continue. */
export const REQUIRED_CONSENTS = CONSENT_TYPES.filter((c) => CONSENTS[c].required);
