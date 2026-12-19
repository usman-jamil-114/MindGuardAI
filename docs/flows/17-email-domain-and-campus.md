# 17. The university-email check and the campus

**Applies to:** register (email), Google sign-up, and the register wizard's details step

Files: 6 `lib/auth/email-domain.ts`, 8 `lib/auth/student-email.ts`, 9 `lib/auth/account.ts`, 14 `lib/auth/register-actions.ts`, table `EmailDomain` and `Campus` in File 1, seed in File 3.

**Who is allowed:** only emails whose domain is in the `EmailDomain` table. Each domain belongs to one `Campus`. The seed (File 3) adds only the real domain `cuilahore.edu.pk`. Any other email, such as Gmail, is refused.

1. **(server)** File 6 `emailDomain("Ali@CUILahore.edu.pk")` gives `cuilahore.edu.pk` (the part after `@`, lower case).
2. **(browser, wizard step 1)** File 58 calls File 14 `previewEmail(email)`. It looks up the domain and returns `{ allowed, campus, parsed }`. A domain that is not allowed shows the error before any account is created.
3. **(server)** File 8 `parseStudentEmail("fa23-bse-044@cuilahore.edu.pk")` reads the COMSATS pattern and gives term `FA`, year `2023`, program `BSE`, roll number `044`. An email that does not follow the pattern gives `null`, and the student types the details by hand. These values only **pre-fill** the form; the student can correct them.
4. **(server)** When the account is really created, Better Auth runs `databaseHooks.user.create.before` (File 10), which calls File 9 `prepareNewUser`. It looks up the domain **again** (the browser check is only a convenience, the server check is the real one). If the domain is not allowed it throws *"Use your university email address to register."* with the code `NOT_UNIVERSITY_EMAIL`. Otherwise it sets `campusId`, `role = STUDENT`, `status = PENDING_VERIFICATION`.
5. The same hook runs for **Google** sign-ups ([flow 04](04-google-login.md)). A refused Google account returns to `/login?error=NOT_UNIVERSITY_EMAIL`, and File 30 `googleErrorKey` turns that code into the message *"That Google account isn't a university account. Choose your university email."*.

**Adding a campus later:** add a row to `Campus` and the domains of that campus to `EmailDomain`. No code change is needed.
