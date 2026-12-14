// File 6 — lib/auth/email-domain.ts
// What it does: gets the domain part of an email address, so the sign-up check can look it up in the EmailDomain table.

/** The part after the @, in lowercase: "Ali@CUILahore.edu.pk" becomes "cuilahore.edu.pk". */
export function emailDomain(email: string): string {
  return email.split("@").pop()?.trim().toLowerCase() ?? "";
}
