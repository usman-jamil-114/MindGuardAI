# 05. Forgot and reset password

**Starts at:** `/forgot-password` · **Ends at:** `/login?reset=1`

**Step A: ask for a code**
1. **(browser)** File 62 `app/(auth)/forgot-password/forgot-form.tsx`, function `send` → File 11 `authClient.emailOtp.requestPasswordReset({ email })`.
2. **(server)** File 13 route → File 10. If the email has an account, the `emailOTP` plugin calls `sendVerificationOTP` with type `forget-password` → File 4 `sendEmail`. The page always says *"If this email has an account, a code was sent."* so nobody can find out which emails exist.

**Step B: new password**
3. **(browser)** File 62 `forgot-form.tsx`, function `reset` → `authClient.emailOtp.resetPassword({ email, otp, password })`.
4. **(server)** Better Auth checks the code and saves the new password hash. The old password stops working.
5. **(browser)** Goes to `/login?reset=1`; File 55 shows *"Password changed."*
