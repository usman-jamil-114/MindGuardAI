// File 91 — lib/auth/emergency-contact.ts
// What it does: reads the student's emergency contact (name, relation, phone), which is saved encrypted as one piece of
// JSON in the student profile. Used by the Account page and by the counselor's case page.

import "server-only";
import { safeDecrypt } from "@/lib/chat/queries";

/** One emergency contact. */
export interface EmergencyContact {
  name: string;
  relation: string;
  phone: string;
}

export const EMPTY_EMERGENCY_CONTACT: EmergencyContact = { name: "", relation: "", phone: "" };

/** Decrypts the saved contact. Returns an empty contact when none is saved or it cannot be read. */
export function parseEmergencyContact(stored: string | null | undefined): EmergencyContact {
  if (!stored) return EMPTY_EMERGENCY_CONTACT;
  try {
    const v = JSON.parse(safeDecrypt(stored)) as Partial<EmergencyContact>;
    return { name: v.name ?? "", relation: v.relation ?? "", phone: v.phone ?? "" };
  } catch {
    return EMPTY_EMERGENCY_CONTACT;
  }
}
