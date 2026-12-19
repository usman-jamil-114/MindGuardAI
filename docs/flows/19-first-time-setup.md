# 19. First-time setup (database and seed)

**When:** once on a new machine or a new database

Files: 1 `prisma/schema.prisma`, 80 `prisma7.config.ts` (config), 2 `lib/db/index.ts`, 3 `prisma/seed.ts`, `.env`.

1. Fill `.env` (database URL, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL=http://localhost:3000`, `FIELD_ENCRYPTION_KEY`, AI key and model, Brevo key, Google keys, admin seed values). **Never commit `.env`.**
2. `npm install`
3. `npx prisma db push` creates every table from File 1 in the database. Then `npx prisma generate` creates the typed database client (in `lib/db/generated`).
4. `npx prisma db seed` runs File 3. It is safe to run again (each step checks first):
   - upserts the campus (Lahore, code `LHR`);
   - upserts the allowed email domains (only `cuilahore.edu.pk`);
   - creates the first **admin** from `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME` (email already verified, role `ADMIN`, status `ACTIVE`, password stored hashed). Public sign-up can never create an admin.
5. `npm run dev` starts the app on port 3000 (the port must match `BETTER_AUTH_URL`, or logins fail with "Invalid origin").

**How the app talks to the database:** File 2 `lib/db/index.ts` creates one shared `PrismaClient` with the `pg` adapter and reuses it in development, so hot reloads do not open new connections.

**Email in development:** with no `BREVO_API_KEY`, File 4 `sendEmail` prints the email in the terminal instead of sending it, so verification codes can be read there.

**Before the demo:** turn off `SHOW_DEBUG`. Only real university domains are allowed, so to test with a real mailbox you need a `cuilahore.edu.pk` address.
