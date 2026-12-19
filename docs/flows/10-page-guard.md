# 10. Protecting a page

Every page that needs a login calls File 12 `lib/auth/session.ts`, function `requireRole(roles)`:

1. `getCurrentUser` reads the cookie, finds the session with Better Auth and then reads the user's **current** role and status from the database (never from the cookie).
2. No user → redirect to `/login`.
3. Status `PENDING_VERIFICATION` → `/onboarding`.
4. Status `PENDING_APPROVAL` or `REJECTED` → `/pending?status=...`.
5. Role not in the allowed list → the person's own home from File 5 `ROLE_HOME` (a student who opens `/admin` lands on `/chat`).
6. Otherwise the user is returned.

Where it is used: Files 67 (student layout), 74 (admin layout), 77 (counselor layout), 69, 70, 71, 75, 76, 78 and the server actions in Files 16 and 27.
