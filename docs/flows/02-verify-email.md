# 02. Verify the email

**Starts at:** `/verify?email=...` · **Ends at:** the person's home page (`/chat`), or `/pending` for a counselor

1. **(browser)** File 60 `app/(auth)/verify/verify-form.tsx`, function `verify`. The person types the 6-digit code.
2. **(browser)** File 11 `lib/auth/client.ts`: `authClient.emailOtp.verifyEmail({ email, otp })` sends the request to File 13 `app/api/auth/[...all]/route.ts` (functions `GET` and `POST`), which hands it to Better Auth in File 10.
3. **(server)** Better Auth checks the code (6 digits, valid for 10 minutes, 5 tries). A wrong code returns *"Invalid OTP"*.
4. **(server)** The user is marked `emailVerified = true`. This triggers the hook in File 10 (`databaseHooks.user.update.after`) → File 9 `lib/auth/account.ts`, function `afterEmailVerified`:
   - **Student:** nothing changes. The status stays `PENDING_VERIFICATION` until onboarding is done (flow [06](06-onboarding.md)).
   - **Counselor:** status becomes `PENDING_APPROVAL` and every active admin gets an email through File 4 `sendEmail` (flow [09](09-counselor-approval.md)).
5. **(server)** File 10 has `emailVerification.autoSignInAfterVerification: true`, so Better Auth creates a session right after the code is accepted. The session hook (`assertCanLogin`, File 9) refuses accounts that are waiting for approval. A new counselor therefore gets the code `PENDING_APPROVAL` back.
6. **(browser)** File 60 function `checkCode`:
   - session created → goes to the role's home from File 7 (`/chat` for a student), no second login;
   - code `PENDING_APPROVAL` or `REJECTED` → goes to `/pending?status=...` (the email *is* verified);
   - no session was returned → falls back to `/login?verified=1`;
   - wrong or expired code → shows the message from File 35 `codeErrorMessage`.

**Resend a code:** File 60 function `resend` → `authClient.emailOtp.sendVerificationOtp` → File 10 `sendVerificationOTP` → File 4 `sendEmail`. The button waits 60 seconds before it can be used again.

**After the code is accepted:** Better Auth marks the email verified and runs `afterEmailVerified` (File 9). A student who already has study details and consents (registered with the wizard) becomes `ACTIVE`. A student without them (Google sign-up) stays `PENDING_VERIFICATION` and is sent to onboarding at the next login. A counselor becomes `PENDING_APPROVAL` and the admins are emailed.
