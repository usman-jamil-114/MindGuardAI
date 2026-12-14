// File 29 — lib/auth/password-rule.ts
// What it does: the password rule in one place: 8 to 128 characters, with at least one letter and one number.
// The register and reset screens show the first problem it finds.

/** Returns a short message when the password is not allowed, or null when it is fine. */
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return "Use at least 8 characters";
  if (password.length > 128) return "Use at most 128 characters";
  if (!/[A-Za-z]/.test(password)) return "Include a letter";
  if (!/\d/.test(password)) return "Include a number";
  return null;
}
