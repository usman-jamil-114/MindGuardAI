# 22. High risk: case, alerts and the crisis banner

**Starts at:** File 27 `sendMessage` gets a final risk of `HIGH` · **Ends at:** an open case, alerts to the on-call counselors and a banner for the student

Files: 27 `lib/chat/actions.ts`, 88 `lib/chat/escalation.ts`, 26 `lib/chat/queries.ts`, 102 `components/chat/crisis-banner.tsx`, 73 `components/chat/chat-thread.tsx`.

1. **(server)** `sendMessage` saves the message, runs the crisis and mood agents at the same time and saves the risk (flow 07, 13).
2. **(server)** If the risk is `HIGH`, File 88 `escalate` runs. It first looks for an **active case** of the student (`OPEN` or `ACKNOWLEDGED`). There can be only one: a database rule (a partial unique index `case_one_active_per_student`) enforces it. A second `HIGH` message reuses the same case. If two messages race, the loser gets a unique-constraint error (P2002) and reuses the winner's case.
3. **(server)** A new case stores: the warning signs, a summary (each AI pass with its level and reason, the matched keywords, the context card text) and the trigger message.
4. **(server)** It finds the counselors who are **on call** at the student's campus (`CounselorProfile.isOnCall`). For each one it saves an in-app `Notification` plus an `Alert` (channel `IN_APP`, status `DELIVERED`) at once. Alerts are **in-app only**: no email is sent.
5. **(server)** **Nobody on call?** The admins get an `ADMIN_WARNING` notification instead, so the case is never silent.
6. **(server)** `escalate` returns `{ caseId, created, counselorsAlerted }` and nothing else is sent after the response.
7. **(server)** `sendMessage` returns `{ risk, banner, caseState, helplines }`. The banner is on only when this message's risk is `MEDIUM/HIGH`. An open case or an older risky message does not bring it back.
8. **(browser)** File 73 shows File 102 `CrisisBanner`: "You don't have to go through this alone", a link to the Help page, the case status ("a counselor has been told" / "{name} is looking after you" with phone and email) and who may read the conversation. The student can close it (a cookie `mg_cd_<userId>` remembers it); a new `MEDIUM/HIGH` message brings it back.

**Reply safety:** the reply agent may only mention phone numbers that are in the helpline list (File 15, `sanitizeReply`).
