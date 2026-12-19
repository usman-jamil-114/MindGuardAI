# 23. Counselor: alerts, cases and conversations

**Starts at:** a counselor opens `/counselor` · **Ends at:** a case is acknowledged and closed

Files: 77 `app/counselor/layout.tsx`, 78 `app/counselor/page.tsx`, 118 `app/counselor/cases/page.tsx`, 119 `app/counselor/cases/[id]/page.tsx`, 120 `.../conversations/page.tsx`, 115 `components/counselor/case-actions.tsx`, 116 `components/counselor/live-alerts.tsx`, 93 `lib/counselor/queries.ts`, 94 `lib/counselor/actions.ts`, 95 `app/api/counselor/alerts/route.ts`.

1. **(server)** File 77 only lets an approved **counselor** in (`requireRole`). The sidebar shows Dashboard, Cases (with the number of active cases) and the counselor's settings.
2. **(browser)** File 116 `LiveAlerts` asks `/api/counselor/alerts?after=...` (File 95) every 15 seconds. New `CASE_ALERT` notifications show as a toast with an "Open case" button.
3. **(server)** File 78 (dashboard) uses `campusStats`: open cases, average time to acknowledge, students with a declining mood, average wellness of the last 7 days, cases per week.
4. **(server)** File 118 lists `activeCases` of **the counselor's campus only**, highest risk first, then the longest waiting.
5. **(server)** File 119 shows one case (`caseDetail`): why the risk was raised (warning signs, each AI pass, keywords), the background summary (context card) and recent wellness scores. The student's email, phone and emergency contact are decrypted **only while the case is active**.
6. **(browser → server)** **Acknowledge** (File 94 `acknowledgeCase`): checks role and campus, moves the case from `OPEN` to `ACKNOWLEDGED` with a conditional update (so two counselors cannot both take it), writes the audit row `CASE_ACKNOWLEDGED`. The student's banner now shows this counselor's name and phone.
7. **(server)** **Resolve / False positive** (`closeCase`): sets the status, the note and the time; audit `CASE_RESOLVED` or `CASE_FALSE_POSITIVE`. Contact details are hidden from then on.
8. **(server)** File 120 shows the **flagged conversations** of that student in full (decrypted) and writes an audit row `CONVERSATION_READ` **every time**. The page only works while the case is active. The counselor can also read conversations the student deleted if they were flagged (soft delete, flow 27).
