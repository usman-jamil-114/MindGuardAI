# 04. Log in with Google

**Starts at:** `/login` or `/register` · **Ends at:** `/go`

You cannot test this with a script, because Google asks for the person's own password. Test it by hand.

1. **(browser)** File 53 `app/(auth)/google-button.tsx`, function `GoogleButton` → File 11 `authClient.signIn.social({ provider: "google", callbackURL: "/go", errorCallbackURL: "/login" })`.
2. **(server)** File 10 sends the browser to Google (`socialProviders.google`, with `prompt: "select_account"`).
3. The person chooses an account at Google. Google sends them back to `/api/auth/callback/google` (File 13).
4. **(server)** If this Google email is new, File 10 creates the user. Before it is saved, File 9 `prepareNewUser` runs (same rule as register: only university domains; role `STUDENT`, status `PENDING_VERIFICATION`). A refused domain returns to `/login?error=...`.
5. **(server)** The session hook (File 9 `assertCanLogin`) runs as in flow [03](03-login.md).
6. **(browser)** Lands on File 65 `/go`. A new Google student goes to `/onboarding` (flow [06](06-onboarding.md)).

