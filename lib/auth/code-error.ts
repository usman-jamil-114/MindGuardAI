// Turns a Better Auth error code (wrong or expired verification code, etc.) into a friendly message.

export function codeErrorMessage(error: { code?: string; status?: number; message?: string }): string {
  if (error.status === 429) return "Too many tries. Wait one minute, then try again.";
  if (error.code === "TOO_MANY_ATTEMPTS") return "Too many wrong tries. Ask for a new code.";
  if (error.code === "OTP_EXPIRED") return "That code has expired. Ask for a new one.";
  if (error.code === "INVALID_OTP") return "That code is wrong. Use the code from the newest email.";
  return error.message || "We could not check the code. Try again.";
}
