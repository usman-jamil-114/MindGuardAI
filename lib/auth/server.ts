// File 10 — lib/auth/server.ts
// What it does: creates the Better Auth server: database, email + password, email codes (OTP), Google login and the
// extra user fields. The account rules themselves live in account.ts (File 9).

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { emailOTP } from "better-auth/plugins/email-otp";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/mail";
import { afterEmailVerified, assertCanLogin, prepareNewUser } from "./account";

const OTP_SUBJECT: Record<string, string> = {
  "email-verification": "Verify your MindGuard email",
  "forget-password": "Your MindGuard password reset code",
  "sign-in": "Your MindGuard sign-in code",
};

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),

  // Our extra columns. input: false means a sign-up request can NOT set them (nobody can send role: "ADMIN").
  user: {
    additionalFields: {
      role: { type: "string", input: false, defaultValue: "STUDENT" },
      status: { type: "string", input: false, defaultValue: "PENDING_VERIFICATION" },
      campusId: { type: "string", input: false, required: false },
    },
  },

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    autoSignIn: false,
  },

  // After the right 6-digit code the person is logged in at once (no second login). Blocked accounts are refused by the session hook below.
  emailVerification: { autoSignInAfterVerification: true },

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      prompt: "select_account",
    },
  },

  databaseHooks: {
    user: {
      // Before a user is saved: university-email check, campus, role and status (File 9).
      create: { before: (user) => prepareNewUser(user) },
      // After a user changes: a verified counselor moves to "waiting for approval" (File 9).
      update: {
        after: async (user) => {
          if (user) await afterEmailVerified(user);
        },
      },
    },
    session: {
      // Before a login creates a session: refuse accounts that are waiting or rejected (File 9).
      create: {
        before: async (session) => {
          await assertCanLogin(session.userId);
        },
      },
    },
  },

  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 10 * 60,
      allowedAttempts: 5,
      resendStrategy: "reuse",
      sendVerificationOnSignUp: true,
      overrideDefaultEmailVerification: true,
      // Sends the 6-digit code by email (or prints it in the terminal when Brevo is not configured).
      async sendVerificationOTP({ email, otp, type }) {
        await sendEmail({
          to: email,
          subject: OTP_SUBJECT[type] ?? "Your MindGuard code",
          text: `Your code is ${otp}. It expires in 10 minutes.\n\nIf you did not ask for this, you can ignore this email.`,
        });
      },
    }),
  ],
});
