# 01. Register (student or counselor)

**Starts at:** `/register` · **Ends at:** `/verify?email=...`

1. **(browser)** File 58 `app/(auth)/register/register-form.tsx` is a 3-step wizard. Step 1: the person picks Student or Counselor and types name, email and password. For a student, File 58 calls `previewEmail` (File 14), which checks the email domain, shows the campus and reads term, year, program and roll number out of the email (File 8). Step 2: the student checks these details. Step 3: the three required consents (File 54 `consent-list.tsx`, rules in File 7) and the optional one. A counselor skips steps 2 and 3. The last step calls `submit`.
2. **(server)** File 14 `lib/auth/register-actions.ts`, function `registerAction`. Cleans the input (trim, lowercase). The role is `COUNSELOR` only if the form says exactly that, anything else becomes `STUDENT`. Checks the password rule (File 29 `password-rule.ts`: 8 or more characters, a letter and a number) and that the email is not used yet. For a student it also checks the study details and consents (File 31 `student-details.ts`) **before** anything is created.
3. **(server)** File 14 calls `auth.api.signUpEmail` from File 10 `lib/auth/server.ts`.
4. **(server)** Before the user is saved, Better Auth runs the hook in File 10 (`databaseHooks.user.create.before`), which calls File 9 `lib/auth/account.ts`, function `prepareNewUser`:
   - looks up the email domain in the `EmailDomain` table (File 6 `emailDomain` cuts out the part after `@`);
   - if the domain is not allowed: error *"Use your university email address to register."*;
   - otherwise sets `campusId`, `role = STUDENT`, `status = PENDING_VERIFICATION`.
5. **(server)** The user row is saved (table `User`, File 1) and the password is stored hashed in table `Account`.
6. **(server)** Better Auth sends the code: File 10 `emailOTP.sendVerificationOTP` → File 4 `lib/mail.ts`, function `sendEmail` (Brevo, or the terminal when no Brevo key is set).
7. **(server)** Back in File 14: a student's profile and consents are saved in one transaction (File 31, `saveStudentDetails`); a counselor gets `role = COUNSELOR` with `prisma.user.update`. (The browser never decides the role.)
8. **(browser)** File 58 moves to `/verify?email=...` (flow [02](02-verify-email.md)).

**Errors the person can see:** empty fields, a weak password, missing study details or consents, email already used, non-university domain.
