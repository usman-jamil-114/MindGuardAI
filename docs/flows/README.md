# Flows: what happens on the server for each event

Each file follows **one** thing a user does, step by step. Every step names the **file number** (see [`../FILES.md`](../FILES.md)) and the **function** that runs.

| Event | File |
|---|---|
| Create an account (student or counselor) | [01-register.md](01-register.md) |
| Verify the email with the 6-digit code | [02-verify-email.md](02-verify-email.md) |
| Log in with email and password | [03-login.md](03-login.md) |
| Log in with Google | [04-google-login.md](04-google-login.md) |
| Forgot and reset password | [05-forgot-reset-password.md](05-forgot-reset-password.md) |
| Finish setting up (Google sign-ups: role, study details, consents) | [06-onboarding.md](06-onboarding.md) |
| Send a chat message (risk check, mood, AI reply) | [07-send-message.md](07-send-message.md) |
| Open a conversation | [08-open-conversation.md](08-open-conversation.md) |
| Counselor approval by an admin | [09-counselor-approval.md](09-counselor-approval.md) |
| Protecting a page (roles and statuses) | [10-page-guard.md](10-page-guard.md) |
| Log out | [11-logout.md](11-logout.md) |
| The three AI agents: the big picture | [12-ai-agents-overview.md](12-ai-agents-overview.md) |
| Crisis agent (risk check) | [13-crisis-agent.md](13-crisis-agent.md) |
| Mood agent | [14-mood-agent.md](14-mood-agent.md) |
| Reply agent | [15-reply-agent.md](15-reply-agent.md) |
| How messages are stored and encrypted | [16-message-storage-encryption.md](16-message-storage-encryption.md) |
| University-email check and the campus | [17-email-domain-and-campus.md](17-email-domain-and-campus.md) |
| Who may log in: blocked accounts and sessions | [18-login-blocking-and-sessions.md](18-login-blocking-and-sessions.md) |
| First-time setup (database and seed) | [19-first-time-setup.md](19-first-time-setup.md) |
| Admin and counselor screens | [20-admin-and-counselor-screens.md](20-admin-and-counselor-screens.md) |
| Student chat screens (Recents, New chat, starters) | [21-student-chat-screens.md](21-student-chat-screens.md) |
| High risk: case, alerts, crisis banner | [22-crisis-escalation-and-cases.md](22-crisis-escalation-and-cases.md) |
| Counselor: alerts, cases, conversations | [23-counselor-cases-and-alerts.md](23-counselor-cases-and-alerts.md) |
| Help page and helplines | [24-help-page-and-helplines.md](24-help-page-and-helplines.md) |
| On-call roster | [25-on-call-roster.md](25-on-call-roster.md) |
| Prompt versions and agent runs | [26-prompts-admin.md](26-prompts-admin.md) |
| Delete a conversation | [27-delete-conversation.md](27-delete-conversation.md) |
| Student account page | [28-student-account.md](28-student-account.md) |
| Memory and context card | [29-memory-and-context-card.md](29-memory-and-context-card.md) |

Reading tip: browser-side steps are marked **(browser)**, server-side steps **(server)**.
