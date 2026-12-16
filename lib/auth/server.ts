// Creates the Better Auth server: database, email + password, email codes (OTP), Google login and the extra user fields.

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
      create: { before: (user) => prepareNewUser(user) },
      update: {
        after: async (user) => {
          if (user) await afterEmailVerified(user);
        },
      },
    },
    session: {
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
