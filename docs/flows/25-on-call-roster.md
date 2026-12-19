# 25. The on-call roster

**Starts at:** a counselor or an admin changes who is on call · **Ends at:** `CounselorProfile.isOnCall` is saved

Files: 121 `app/counselor/settings/page.tsx`, 117 `components/counselor/on-call-form.tsx`, 94 `lib/counselor/actions.ts` (`updateOnCall`), 124 `app/admin/on-call/page.tsx`, 98 `lib/admin/on-call-actions.ts`.

1. **(browser)** A counselor opens "On-call settings", writes an alert phone number and ticks "I am on call".
2. **(server)** `updateOnCall` checks the role. Being on call **needs a phone number** (3–15 digits rule). It saves the profile and writes the audit row `ONCALL_CHANGED`.
3. **(server)** An admin sees the roster of each campus in `/admin/on-call` and can put a counselor on or off call (`setOnCallByAdmin`; the button is disabled without a phone number).
4. **Why it matters:** flow 22 sends alerts only to counselors who are on call at the student's campus. If nobody is, `/admin` shows "No counselor on call at {campus}" and the admins are notified when a HIGH case opens.
