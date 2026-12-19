# 06. Student onboarding

**Starts at:** `/onboarding` · **Ends at:** `/chat`

This page is for accounts without study details, mainly Google sign-ups. (Students who register with the wizard in flow [01](01-register.md) have already given these details and skip this page.) File 12 `requireRole` sends every `PENDING_VERIFICATION` user here.

1. **(server)** File 63 `app/(auth)/onboarding/page.tsx`, function `OnboardingPage`: gets the user with File 12 `getCurrentUser`, sends finished accounts away, and pre-fills the form from the email with File 8 `parseStudentEmail` (for example `fa23-bse-044@...` gives FA, 2023, BSE, 044).
2. **(browser)** File 64 `onboarding-form.tsx`, function `OnboardingForm`: shows the Student / Counselor choice; for a student, the four fields and the consents (File 54, rules in File 7).
3. **(server)** File 15 `lib/auth/onboarding-actions.ts`, function `completeOnboarding`:
   - checks the user has not finished yet (otherwise goes to `ROLE_HOME` from File 5);
   - for a student, File 31 `checkStudentDetails` validates term (FA or SP), year (2000 to 2100), program (2 to 6 letters), roll number (3 or 4 digits) and that all `REQUIRED_CONSENTS` (File 7) are ticked;
   - on any error returns the message; the form (File 64, `useKeepForm` File 34) keeps what was typed.
4. **(server)** Student: one database transaction (all or nothing) with `user.update` (role STUDENT) and File 31 `saveStudentDetails`. Counselor: `user.update` with role COUNSELOR.
5. **(server)** `activateIfReady` (File 9): a student becomes `ACTIVE`, a counselor becomes `PENDING_APPROVAL` and the admins are emailed.
6. **(server)** `redirect`: a student goes to `/chat`, a counselor to `/pending?status=PENDING_APPROVAL`.
