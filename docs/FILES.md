# MindGuard AI: all files, in order

Every source file has a number. The number is the first line of the file (`// File 21 — lib/ai/crisis.ts`). A file only depends on files with a **lower** number where possible, so read from 1 upward and you meet each idea before you need it.

Files 1 to 27 and 81 to 101 are the server side (database, accounts, AI, chat, cases, helplines, prompts). Files 28 to 80 and 102 to 128 are what the user sees (the screens copy the design of the first MindGuard project exactly). The step-by-step story of each action (register, login, send a message...) is in [`docs/flows/`](flows/README.md).

| Column | Meaning |
|---|---|
| No. | File number |
| Depends on | File numbers this file imports from your own project |

## Database and setup

| No. | File | What it does | Depends on |
|---|---|---|---|
| 1 | `prisma/schema.prisma` | defines every database table (users, sessions, campuses, consents, conversations, messages, mood records, memory, cases and alerts, helplines, prompts, notifications, audit log) and the roles and statuses a user can have. Change it, then run: npx prisma db push, then npx prisma generate. | - |
| 2 | `lib/db/index.ts` | creates the one shared database connection used by the whole app, tuned for Neon + Vercel: idle connections are dropped before Neon closes them, a query that fails because the connection was lost is tried again, and transactions get more time. Your code → PrismaClient → PrismaPg adapter → pg driver → Neon (PostgreSQL) | - |
| 3 | `prisma/seed.ts` | fills a fresh database with the first data the app needs: the campus, the allowed university email domains, the first admin account, the emergency helpline and guidance texts, and version 1 of the agent prompts. Safe to run more than once. Run it with: npx prisma db seed | 2, 101 |
| 4 | `lib/mail.ts` | sends an email through the Brevo API. If no Brevo key is set, it prints the email in the terminal instead, so verification codes can be read during development. | - |
| 129 | `prisma/seed-demo.ts` | adds the demo accounts of the project team (two students and two counselors) so the app can be tried at once. They are ACTIVE and already verified; counselors are approved. The passwords are simple on purpose: change them after the first login. Safe to run more than once (an existing email is skipped; an existing Google account only gets a password added). Run it with: npx tsx prisma/seed-demo.ts | 2 |

## Accounts and login (server side)

| No. | File | What it does | Depends on |
|---|---|---|---|
| 5 | `lib/auth/roles.ts` | one place that says where each role lands after login, which account statuses may never log in, and the message shown for each of them. | - |
| 6 | `lib/auth/email-domain.ts` | gets the domain part of an email address, so the sign-up check can look it up in the EmailDomain table. | - |
| 7 | `lib/auth/consents.ts` | the four consents a student gives (three required, one optional). The wording shown on screen is in messages/en.json (consentTERMS ...). Used by the register wizard, the onboarding form and the server actions. | - |
| 8 | `lib/auth/student-email.ts` | reads the term, year, program and roll number out of a COMSATS student email such as fa23-bse-044@cuilahore.edu.pk, so the onboarding form can be pre-filled. | - |
| 9 | `lib/auth/account.ts` | the account rules that Better Auth calls at three moments: before a user is created, after the email is verified, and before a session is created. It also decides when a verified account becomes ACTIVE. server.ts only wires these in. | 2, 4, 5, 6, 7, 30 |
| 10 | `lib/auth/server.ts` | creates the Better Auth server: database, email + password, email codes (OTP), Google login and the extra user fields. The account rules themselves live in account.ts (File 9). | 2, 4, 9 |
| 11 | `lib/auth/client.ts` | the browser side of Better Auth. Pages call authClient to sign in, sign out, verify codes and reset passwords. | - |
| 12 | `lib/auth/session.ts` | finds out who is logged in (read fresh from the database) and guards pages by role and status. | 2, 5, 10 |
| 13 | `app/api/auth/[...all]/route.ts` | the single web address (/api/auth/...) that receives every login, sign-up and code request from the browser and hands it to the Better Auth server (File 10). | 10 |
| 14 | `lib/auth/register-actions.ts` | the server actions behind the register wizard. previewEmail checks the email domain and reads the study details out of it; registerAction creates the account (and, for students, saves the study details and consents). The browser is never trusted with the role: it is set here. | 2, 6, 8, 10, 29, 31 |
| 15 | `lib/auth/onboarding-actions.ts` | the server action behind the "Finish setting up" form, for accounts that have no study details yet (for example Google sign-ups). It saves the role, the study details and the consents, then sends the person on. | 2, 5, 9, 12, 31 |
| 16 | `lib/admin/approval-actions.ts` | the server action behind the Approve and Reject buttons. An admin approves or rejects a counselor who is waiting, and the counselor is told by email. | 2, 4, 12, 81 |
| 89 | `lib/auth/profile-actions.ts` | the server actions of the student's Account page: change the name, the phone number and the emergency contact. Phone numbers are saved encrypted. A counselor sees them only while the student's case is active. | 2, 12, 24 |
| 90 | `lib/auth/consent-actions.ts` | the server action behind the consent switches on the Account page. A change is a new row in the append-only Consent table. Withdrawing a required consent pauses the chat. | 2, 7, 12 |
| 91 | `lib/auth/emergency-contact.ts` | reads the student's emergency contact (name, relation, phone), which is saved encrypted as one piece of JSON in the student profile. Used by the Account page and by the counselor's case page. | 26 |
| 92 | `lib/auth/language-actions.ts` | the server action that saves the language MindGuard replies in (English or Roman Urdu). It only changes the AI's replies; the screens stay in English. | 2, 12 |

## AI agents (server side)

| No. | File | What it does | Depends on |
|---|---|---|---|
| 17 | `lib/ai/types.ts` | the one small type shared by all three AI agents: a single turn of the conversation. | - |
| 18 | `lib/ai/client.ts` | creates the AI connection (any OpenAI-compatible service, such as OpenRouter) and says which model to use. All three agents (crisis, mood, reply) share it. | - |
| 19 | `lib/ai/risk.ts` | the four risk levels and the three small rules for combining them (highest wins, keywords only raise, an empty result counts as MEDIUM). | - |
| 20 | `lib/ai/keywords.ts` | the keyword safety net. It looks for dangerous phrases (English and Roman Urdu) in a message and returns HIGH, MEDIUM or NONE. It can only raise the risk level, never lower it. | 19 |
| 21 | `lib/ai/crisis.ts` | the crisis agent. It asks the AI 1 to 3 times how risky the latest message is (using the saved prompt, the context card and the recent messages), adds the keyword check, and returns the final risk level (highest wins; a failed check counts as MEDIUM). It also returns what a counselor needs to see: warning signs and each check's reason. | 18, 19, 20, 84, 85, 86 |
| 22 | `lib/ai/mood.ts` | the mood agent. It asks the AI for the emotions, a wellness score (1 to 10), a severity and possible symptoms of the latest message. If the AI fails, it returns no mood and the chat carries on. | 18, 84, 85, 86 |
| 23 | `lib/ai/reply.ts` | the reply agent. It writes the answer the student reads. It knows the risk level, the mood, the context card, what MindGuard remembers, and the student's reply language. It removes diagnoses and invented phone numbers, and falls back to a safe message (in the student's language) if the AI fails. | 18, 19, 22, 84, 85, 86 |
| 84 | `lib/ai/prompts.ts` | gives each AI agent its instructions. The text comes from the active saved version (admins edit it on /admin/prompts); if none is saved, a short built-in text is used. A fixed safety layer is always added in code. | 2 |
| 85 | `lib/ai/context.ts` | collects the background the agents get before they answer: the student's first name and reply language, the context card (short summary), remembered items, the last 10 messages, the crisis and cultural guidance, and the verified helplines of the student's campus. It also formats that background as text for a prompt. | 2, 24 |
| 86 | `lib/ai/runs.ts` | records every AI call (which agent, which prompt version, tokens, time, success or failure) in the AgentRun table. Each agent returns its own RunRecord; saveRuns stores them after the message is saved. | 2 |
| 87 | `lib/ai/memory.ts` | the memory agent. It has no prompt: it is plain rules that run after each chat message. It works out the student's mood trend (improving, stable, declining) from daily averages, remembers symptoms that came up twice or more, and writes a short background summary (the context card), saving a new version only when it changes. | 2 |

## Chat (server side)

| No. | File | What it does | Depends on |
|---|---|---|---|
| 24 | `lib/chat/crypto.ts` | locks (encrypts) and unlocks (decrypts) message text with AES-256-GCM, using the secret key from .env (FIELD_ENCRYPTION_KEY). Messages are stored locked in the database. | - |
| 25 | `lib/chat/messages.ts` | the database steps of sending a message: save the student's message, save the risk and mood results (and the AI call records), and save the AI's reply. sendMessage in actions.ts calls them in order. | 2, 19, 22, 24 |
| 26 | `lib/chat/queries.ts` | the database reads for the chat screens: the student's conversation list, one conversation with its decrypted messages (owner only), the helplines of a campus, the crisis banner state, the case state, and the check that the student has given the consents chat needs. | 2, 7, 9, 19, 24 |
| 27 | `lib/chat/actions.ts` | the server actions of the chat. sendMessage: saves the message, checks risk and mood at the same time, opens a case and alerts the on-call counselors in the app on HIGH risk, writes the reply and refreshes the memory. deleteConversation: hides or erases a conversation. The database steps are in messages.ts (File 25). | 2, 12, 19, 21, 22, 23, 25, 26, 81, 83, 85, 86, 87, 88 |
| 83 | `lib/chat/deletion.ts` | decides how a student's "delete conversation" is carried out: erased for good (hard) or only hidden (soft). Conversations that matter for safety (flagged, linked to a case, read by a counselor, or still being processed) are only hidden, so a counselor can still read them while a case is active. | 19 |
| 88 | `lib/chat/escalation.ts` | turns a HIGH-risk message into a case and alerts every on-call counselor of the student's campus. The alert appears in the counselor's app at once (in-app only, no email). A student has at most one active case: a second HIGH message reuses it and alerts the counselors again. If nobody is on call, the admins are told in the app. | 2 |

## Safety, cases and audit (server side)

| No. | File | What it does | Depends on |
|---|---|---|---|
| 81 | `lib/audit.ts` | writes one line to the audit log (who did what to whom). The log is append-only: the app never edits or deletes a row. Used by case actions, admin actions, conversation delete and counselor reading. | 2 |
| 82 | `lib/auth/authorize.ts` | the list of things each role may do (permissions) and the check that every server action runs first. Row-level rules (own campus, own case) are added to each database query by the caller. | - |
| 93 | `lib/counselor/queries.ts` | the database reads of the counselor screens: the active cases of the counselor's campus (highest risk first), one case with the reason it was raised, the flagged conversations of the case (decrypted, only while the case is active), and the dashboard numbers. | 2, 12, 26, 91 |
| 94 | `lib/counselor/actions.ts` | the server actions of the counselor: acknowledge a case, close it (resolved or false positive, with a note), and set their own phone number and on-call status. Each one checks the role, the campus and writes the audit log. | 2, 81, 82, 93 |
| 95 | `app/api/counselor/alerts/route.ts` | the address the counselor's browser asks every few seconds for new case alerts (the live toast). Only an active counselor gets an answer. | 2, 10 |
| 96 | `lib/admin/require-admin.ts` | the first line of every admin action: the caller must be an ADMIN and hold the permission asked for. | 12, 82 |
| 97 | `lib/admin/helpline-actions.ts` | the server actions of the helplines page: add, edit, show/hide, delete a helpline, and one click to add a counselor as a helpline. Every helpline number students see comes from here. | 2, 81, 96, 99 |
| 98 | `lib/admin/on-call-actions.ts` | the server action that lets an admin put a counselor on or off call. Being on call needs a phone number. | 2, 81, 96 |
| 99 | `lib/admin/prompt-actions.ts` | the server actions of the prompts page: save a new version of an agent's instructions (inactive), and activate a version (only one is active per agent). | 2, 81, 84, 96 |
| 100 | `proxy.ts` | the first gate in front of the logged-in pages. With no session cookie the visitor is sent to /login. This is only a quick redirect, not the real security: every page and action checks role and status on the server. | - |
| 101 | `prisma/seed-prompts.ts` | version 1 of the instructions (prompts) of the three AI agents. The seed saves them as the active versions. Admins write later versions on /admin/prompts. The safety layer (lib/ai/prompts.ts) is added in code. | - |

## Screen texts and small helpers

| No. | File | What it does | Depends on |
|---|---|---|---|
| 28 | `lib/messages.ts` | the screen texts. Every sentence on the screens lives in messages/en.json; a screen asks for one with t("loginTitle"). It replaces the old next-intl library with a few lines (the app is English only), and works in both server and browser components. {name} style placeholders are filled from the second argument. | - |
| 29 | `lib/auth/password-rule.ts` | the password rule in one place: 8 to 128 characters, with at least one letter and one number. The register and reset screens show the first problem it finds. | - |
| 30 | `lib/auth/google-error.ts` | turns the error code Better Auth puts in /login?error=... after a failed Google login into the key of a message in messages/en.json. | - |
| 31 | `lib/auth/student-details.ts` | checks the study details (term, year, program, roll number) and the consents of a student, and saves them. The register action (File 14) and the onboarding action (File 15) both use it, so both apply the same rules. | 2, 7 |
| 32 | `lib/utils.ts` | the cn() helper that joins Tailwind class names and resolves conflicts between them. | - |
| 33 | `lib/run-safely.ts` | runs a browser-side server call and turns an unexpected failure into a normal error message instead of a crash. | - |
| 34 | `lib/use-keep-form.ts` | a form hook that keeps what the person typed when the server answers with an error (React would otherwise clear it). | - |
| 35 | `lib/auth/code-error.ts` | turns a Better Auth error code (wrong or expired verification code, etc.) into a friendly message. | - |

## Design system and shell

| No. | File | What it does | Depends on |
|---|---|---|---|
| 36 | `app/globals.css` | the design system: colours, type sizes, radii, shadows and the small animations used on every screen.  | - |
| 37 | `components/brand/logo.tsx` | the MindGuard logo: the brain mark and the word mark. | 32 |
| 38 | `components/ui/button.tsx` | the Button component (primary, secondary, ghost; sizes; loading state). | 32 |
| 39 | `components/ui/field.tsx` | form pieces: Field (label + hint + error), Input, Select, FormError and FormNotice. | 32 |
| 40 | `components/ui/badge.tsx` | the small coloured Badge label. | 32 |
| 41 | `components/ui/page-header.tsx` | PageHeader (title + description) and Panel (the white rounded card) used on admin and counselor pages. | - |
| 42 | `components/ui/password-input.tsx` | a password box with a show/hide eye button. | 28, 32, 39 |
| 43 | `components/ui/submit-button.tsx` | a form submit button that shows a spinner while the form is sending. | 38 |
| 44 | `components/shell/nav-link.tsx` | one sidebar link that highlights itself when its page is open. | 32 |
| 45 | `components/shell/logout-button.tsx` | the log-out button: ends the session and goes to the login page. | 11, 28, 32 |
| 46 | `components/shell/user-chip.tsx` | the person's initials, name and a detail line, with the log-out button, at the foot of a sidebar. | 45 |
| 47 | `components/shell/responsive-shell.tsx` | the page frame with a sidebar on large screens and a drawer on small ones. | 32 |
| 48 | `components/shell/site-header.tsx` | the top bar of the landing, sign-in and Help pages, with the "Get help" link (hidden on the Help page itself). | 28, 37 |
| 49 | `components/shell/staff-shell.tsx` | the sidebar frame for counselor and admin pages (grouped links, count badges, user chip). | 28, 37, 44, 46, 47 |
| 50 | `app/layout.tsx` | the root layout: font, page title, and the toast area. Wraps every page. | - |

## Landing and account screens

| No. | File | What it does | Depends on |
|---|---|---|---|
| 51 | `app/page.tsx` | the landing page (/): what MindGuard is, how it works, privacy, and sign-up buttons. Signed-in people see a way back into the app. | 5, 12, 28, 32, 37, 48 |
| 52 | `app/(auth)/layout.tsx` | the frame of every sign-in page: header, the form column and the "what happens to what you write" panel. | 28, 37, 48 |
| 53 | `app/(auth)/google-button.tsx` | the "Continue with Google" button. | 11, 28, 38 |
| 54 | `app/(auth)/consent-list.tsx` | the list of consent check boxes (three required, one optional) shared by register and onboarding. | 7, 28 |
| 55 | `app/(auth)/login/page.tsx` | the login page (/login): shows notices (verified, password reset, Google errors) and the form. | 5, 28, 30, 53, 56 |
| 56 | `app/(auth)/login/login-form.tsx` | the login form: email + password, sends unverified people to /verify and blocked people to /pending. Active people go straight to their home page; everyone else goes through /go, which decides where they belong. | 5, 11, 28, 33, 38, 39, 42 |
| 57 | `app/(auth)/register/page.tsx` | the register page (/register). | 28, 53, 58 |
| 58 | `app/(auth)/register/register-form.tsx` | the 3-step register wizard: account, study details, consents. | 7, 14, 28, 32, 33, 38, 39, 42, 54 |
| 59 | `app/(auth)/verify/page.tsx` | the page (/verify) where the 6-digit email code is entered. | 28, 60 |
| 60 | `app/(auth)/verify/verify-form.tsx` | the code form with a 60 second "send again" timer. A right code logs the person in at once. | 5, 11, 28, 33, 35, 38, 39 |
| 61 | `app/(auth)/forgot-password/page.tsx` | the forgot-password page (/forgot-password). | 28, 62 |
| 62 | `app/(auth)/forgot-password/forgot-form.tsx` | the two-step form: ask for a code, then set a new password. | 11, 28, 29, 33, 35, 38, 39, 42 |
| 63 | `app/(auth)/onboarding/page.tsx` | the "Finish setting up" page (/onboarding) for accounts without study details (Google sign-ups). | 2, 5, 8, 12, 28, 64 |
| 64 | `app/(auth)/onboarding/onboarding-form.tsx` | the onboarding form: role, study details and consents. | 15, 28, 34, 38, 39, 54 |
| 65 | `app/(auth)/go/page.tsx` | the "traffic officer" page (/go). After every login it sends the person to the right place for their status and role: onboarding, the waiting page, or their own home page. | 5, 12 |
| 66 | `app/(auth)/pending/page.tsx` | the account status page (/pending): waiting for approval, rejected or deactivated. | 28 |
| 106 | `app/(student)/account/page.tsx` | the student's Account page (/account): email, campus and registration (read only), name, reply language, phone, emergency contact, consents and change password. | 2, 9, 12, 26, 28, 41, 91, 107, 108, 109, 111, 112, 113 |
| 107 | `components/account/consent-section.tsx` | the consent switches on the Account page. The student can withdraw or give back each consent; withdrawing a required one pauses the chat. | 7, 28, 90 |
| 108 | `components/account/emergency-contact-form.tsx` | the form to add, change or remove one emergency contact (name, relation, phone). Clear all fields and save to remove it. | 38, 89 |
| 109 | `components/account/name-form.tsx` | the form to change the student's name. The chat greets the student by its first word. | 38, 89 |
| 110 | `components/account/password-form.tsx` | the change-password form (email and password accounts only). Other devices are signed out after a change. | 11, 28, 38, 39, 42 |
| 111 | `components/account/password-section.tsx` | the "Password" block of the Account page. It shows nothing for Google accounts, which have no password. | 2, 28, 41, 110 |
| 112 | `components/account/phone-form.tsx` | the form for the student's own phone number (optional). A counselor sees it only while a case is open for the student. | 38, 89 |
| 113 | `components/account/reply-language-form.tsx` | the choice of the language MindGuard replies in (English or Roman Urdu). It saves when you pick one; the screens stay in English. | 32, 92 |

## Student chat screens

| No. | File | What it does | Depends on |
|---|---|---|---|
| 67 | `app/(student)/layout.tsx` | the student frame: sidebar with New chat, Account, Recents, the Help button and the student's name. Only students can open it. On small screens the same sidebar is a drawer from the right and "Get help now" stays in the top bar. | 2, 12, 26, 28, 37, 44, 46, 47, 72, 104 |
| 68 | `app/(student)/chat/layout.tsx` | makes the chat area exactly one screen tall so only the messages scroll. It also allows the chat (and its send-message action) up to 60 seconds on Vercel, because the risk, mood and reply AI calls together can take a while. | 12 |
| 69 | `app/(student)/chat/page.tsx` | the chat home (/chat): greeting and four starter buttons. | 12, 28, 37 |
| 70 | `app/(student)/chat/new/page.tsx` | a blank conversation (/chat/new). Nothing is stored until the first message is sent. | 12, 26, 73 |
| 71 | `app/(student)/chat/[id]/page.tsx` | one conversation (/chat/<id>). Only its owner can open it; anyone else gets "not found". | 12, 26, 73 |
| 72 | `components/chat/conversation-list.tsx` | the "Recents" list in the student sidebar: past conversations, All / Flagged tabs, a menu to delete a conversation (with confirmation and a message). It can be folded and has no scrollbar of its own. | 27, 28, 32, 103 |
| 73 | `components/chat/chat-thread.tsx` | the message screen: bubbles, typing dots, input box and the call to sendMessage. | 26, 27, 28, 32, 37, 102 |
| 102 | `components/chat/crisis-banner.tsx` | the red notice at the top of a chat after a MEDIUM or HIGH message was sent. It links to the Help page, shows the case status and the counselor who took the case, and can be closed. | 26, 28 |
| 103 | `components/chat/delete-conversation-dialog.tsx` | the confirmation window shown before a conversation is deleted. It uses the browser's own dialog, so focus stays inside it and Esc closes it. | 28 |
| 104 | `components/shell/help-button.tsx` | the "Get help now" button shown on every student screen. It opens the Help page with the verified phone numbers. | 28, 32 |
| 105 | `app/help/page.tsx` | the Help page (/help), open to everyone even when logged out. It lists the verified helplines of the student's campus (every number comes from the database) and the guidance texts. | 2, 12, 48 |

## Counselor screens

| No. | File | What it does | Depends on |
|---|---|---|---|
| 114 | `components/counselor/badges.tsx` | small labels and a helper for the counselor screens: the risk badge (High/Medium/Low), the case status badge, and "waited" which turns two times into "12 min" or "3 h 5 min". | 40 |
| 115 | `components/counselor/case-actions.tsx` | the buttons on a case: Acknowledge, and Resolve / False positive with an outcome note. Hidden when the case is already closed. | 34, 38, 39, 94 |
| 116 | `components/counselor/live-alerts.tsx` | checks every 15 seconds while a counselor has the console open and shows a toast for each new case alert, with a button to open the case. | - |
| 117 | `components/counselor/on-call-form.tsx` | the counselor's own form: alert phone number and the "I am on call" switch. | 34, 38, 39, 94 |
| 118 | `app/counselor/cases/page.tsx` | the Cases page (/counselor/cases): active cases of the counselor's campus, highest risk first, then the longest waiting. | 41, 93, 114 |
| 119 | `app/counselor/cases/[id]/page.tsx` | one case: why the risk was raised, background summary, actions, contact details (only while the case is active), and the timeline. | 41, 93, 114, 115 |
| 120 | `app/counselor/cases/[id]/conversations/page.tsx` | the flagged conversations of a case in full. Only while the case is active. Every view is written to the audit log. | 41, 81, 93, 114 |
| 121 | `app/counselor/settings/page.tsx` | the counselor's settings page: alert phone, on-call switch and change password. | 2, 41, 93, 111, 117 |
| 77 | `app/counselor/layout.tsx` | the counselor frame (sidebar): Dashboard, Cases (with the number of active cases) and the counselor's own settings. It also shows live case alerts. Only approved counselors can open it. | 2, 12, 28, 49, 116 |
| 78 | `app/counselor/page.tsx` | the counselor dashboard (/counselor): open cases, average time to acknowledge, students with declining mood, average wellness, the active cases and cases per week. | 41, 93, 114 |

## Admin screens

| No. | File | What it does | Depends on |
|---|---|---|---|
| 122 | `app/admin/account/page.tsx` | the admin's account page: change password. | 12, 41, 111 |
| 123 | `app/admin/helplines/page.tsx` | the helplines page (/admin/helplines): add, edit, hide and delete the numbers students see on the Help page, or add an active counselor as a helpline with one click. | 2, 12, 39, 40, 41, 43, 97, 126, 127 |
| 124 | `app/admin/on-call/page.tsx` | the on-call roster (/admin/on-call): who receives high-risk alerts on each campus. A campus with nobody on call is flagged. | 2, 12, 40, 41, 43, 98 |
| 125 | `app/admin/prompts/page.tsx` | the prompts page (/admin/prompts): the versions of each agent's instructions. One version is active; saving makes a new inactive version; old ones are never changed. | 2, 12, 32, 39, 40, 41, 43, 99, 126 |
| 126 | `components/admin/action-form.tsx` | the form used on admin pages: shows an error under the form, a toast when saved, and can clear itself or go to another page. Also holds the shared Textarea. | 34, 38, 39, 99 |
| 127 | `components/admin/helpline-row.tsx` | one helpline in the admin list: Active/Inactive badge, Edit (opens a form in place), Activate/Deactivate and Delete (asks to confirm). | 38, 39, 40, 97 |
| 74 | `app/admin/layout.tsx` | the admin console frame (sidebar): Overview, People (Approvals, On-call), Content (Helplines, Prompts) and Account. Only admins can open it. No admin screen ever loads conversation text. | 2, 12, 28, 49 |
| 75 | `app/admin/page.tsx` | the admin overview: numbers (students, counselors, on call, open cases) and what needs attention (no helplines, nobody on call at a campus, counselors waiting for approval). | 2, 41 |
| 76 | `app/admin/approvals/page.tsx` | the counselor approvals list (/admin/approvals) with Approve and Reject buttons. | 2, 16, 41, 43, 46 |

## Errors and config

| No. | File | What it does | Depends on |
|---|---|---|---|
| 128 | `app/error.tsx` | the page shown when something breaks on a screen: a calm message, a Try again button, and the helplines link for students. | 28, 38 |
| 79 | `next.config.ts` | Next.js settings. It also switches on Tailwind CSS through the Turbopack loader. | - |
| 80 | `prisma7.config.ts` | Prisma settings: where the schema and the database URL are. | - |
