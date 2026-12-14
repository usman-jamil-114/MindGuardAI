// File 11 — lib/auth/client.ts
// What it does: the browser side of Better Auth. Pages call authClient to sign in, sign out, verify codes and reset passwords.
import { createAuthClient } from "better-auth/react";
import { emailOTPClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({ plugins: [emailOTPClient()] });