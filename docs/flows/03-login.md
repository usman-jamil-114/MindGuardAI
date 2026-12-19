# 03. Log in with email and password

**Starts at:** `/login` · **Ends at:** the person's home page (`/chat`, `/counselor`, `/admin`), `/onboarding` or `/pending`

1. **(browser)** File 56 `app/(auth)/login/login-form.tsx`, function `onSubmit` → File 11 `authClient.signIn.email`.
2. **(server)** File 13 route → File 10 Better Auth checks the password. Because `requireEmailVerification` is on, an unverified email is refused with the code `EMAIL_NOT_VERIFIED`.
3. **(server)** Before the session is created, File 10 (`databaseHooks.session.create.before`) calls File 9 `lib/auth/account.ts`, function `assertCanLogin`. A counselor who is `PENDING_APPROVAL` or `REJECTED` is refused (messages from File 5 `BLOCKED_MESSAGE`).
4. **(server)** The session is saved (table `Session`) and a cookie is set.
5. **(browser)** File 56 `login-form.tsx` reads the result:
   - `EMAIL_NOT_VERIFIED` → asks for a new code and goes to `/verify` (flow [02](02-verify-email.md));
   - `PENDING_APPROVAL` or `REJECTED` → goes to File 66 `/pending?status=...`;
   - wrong password → *"That email and password don't match."*;
   - success → an ACTIVE person goes straight to their home page (`/chat`, `/counselor` or `/admin`); anyone else goes to `/go`, which decides (next step).
6. **(server)** File 65 `app/(auth)/go/page.tsx`, function `Go`, asks File 12 `getCurrentUser` who is logged in and redirects:
   - `PENDING_VERIFICATION` → `/onboarding`
   - blocked status → `/pending`
   - otherwise → `ROLE_HOME[role]` from File 5.
