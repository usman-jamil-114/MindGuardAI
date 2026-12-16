// Gets the domain part of an email address, so the sign-up check can look it up in the EmailDomain table.

export function emailDomain(email: string): string {
  return email.split("@").pop()?.trim().toLowerCase() ?? "";
}
