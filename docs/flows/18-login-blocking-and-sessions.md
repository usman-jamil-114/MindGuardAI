# 18. Who may log in: blocked accounts and sessions

**Applies to:** every login (password or Google)

Files: 9 `lib/auth/account.ts`, 10 `lib/auth/server.ts`, 5 `lib/auth/roles.ts`, 12 `lib/auth/session.ts`, 56 `login-form.tsx`, 55 `login/page.tsx`.

1. **(server)** Before Better Auth creates a session, `databaseHooks.session.create.before` (File 10) calls File 9 `assertCanLogin(userId)`.
2. **(server)** `assertCanLogin` reads the user's **current** status from the database. If it is `PENDING_APPROVAL` or `REJECTED` (the `BLOCKED_STATUSES` of File 5) it throws an error with that status as the code, so **no session is created**. Other statuses pass, including `PENDING_VERIFICATION` (so a student can reach `/onboarding`).
3. **(browser)** File 56 receives the error. A blocked code sends the person to `/pending?status=...` (File 66), which says "waiting for approval" or "not approved". The same is done for a Google login: Better Auth returns to `/login?error=<STATUS>` and File 55 redirects to `/pending`.
4. **(server)** After a successful login the browser goes to `/go` (File 65), which sends the person home: `/chat` for students, `/counselor`, `/admin` ([flow 03](03-login.md)).
5. **(server)** Every protected page then calls `requireRole` ([flow 10](10-page-guard.md)). It re-reads role and status from the database on every request, so a change by an admin takes effect immediately.

**Rejecting a counselor** also deletes all of that person's rows in the `Session` table (File 16 `decideCounselor`), so they are logged out on every device at once.

**Status table**
| Status | Who | Can log in? | Goes to |
|---|---|---|---|
| `PENDING_VERIFICATION` | new account (email not verified, or student without details) | yes, after verifying | `/verify` or `/onboarding` |
| `ACTIVE` | student after details and consents; approved counselor; admin | yes | their home |
| `PENDING_APPROVAL` | counselor waiting for an admin | **no** | `/pending` |
| `REJECTED` | counselor refused by an admin | **no** | `/pending` |
