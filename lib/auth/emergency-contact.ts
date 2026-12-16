// Reads the student's emergency contact (name, relation, phone), which is saved encrypted as one piece of JSON in the student profile.

import "server-only";
import { safeDecrypt } from "@/lib/chat/queries";

export interface EmergencyContact {
  name: string;
  relation: string;
  phone: string;
}

export const EMPTY_EMERGENCY_CONTACT: EmergencyContact = { name: "", relation: "", phone: "" };

export function parseEmergencyContact(stored: string | null | undefined): EmergencyContact {
  if (!stored) return EMPTY_EMERGENCY_CONTACT;
  try {
    const v = JSON.parse(safeDecrypt(stored)) as Partial<EmergencyContact>;
    return { name: v.name ?? "", relation: v.relation ?? "", phone: v.phone ?? "" };
  } catch {
    return EMPTY_EMERGENCY_CONTACT;
  }
}
