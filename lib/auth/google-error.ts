// Turns the error code Better Auth puts in /login?error=... after a failed Google login into the key of a message in messages/en.json.

export const DOMAIN_ERROR_CODE = "NOT_UNIVERSITY_EMAIL";

export function googleErrorKey(code: string): string {
  const c = code.toLowerCase();
  if (code === DOMAIN_ERROR_CODE) return "googleDomain";
  if (c === "access_denied") return "googleCancelled";
  if (c === "account_not_linked") return "googleNotLinked";
  if (c.includes("state") || c.includes("restart") || c === "invalid_code" || c === "no_code") return "googleExpired";
  return "googleFailed";
}
