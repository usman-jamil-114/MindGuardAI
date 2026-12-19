# 20. The admin and counselor screens

**Starts at:** `/admin`, `/admin/approvals`, `/counselor`

Files: 74 `app/admin/layout.tsx`, 75 `app/admin/page.tsx`, 76 `app/admin/approvals/page.tsx`, 77 `app/counselor/layout.tsx`, 78 `app/counselor/page.tsx`, 49 `staff-shell.tsx`, 16 `approval-actions.ts`.

**Admin**
1. **(server)** File 74 `AdminLayout` calls `requireRole(["ADMIN"])`, counts counselors with status `PENDING_APPROVAL` and puts that number as a badge on the *Approvals* link of the sidebar (File 49).
2. **(server)** File 75 `/admin` counts active students, active counselors and the waiting counselors. If anyone is waiting it shows a "N counselors waiting for approval" row that links to `/admin/approvals`. *On call now* and *Open cases* show `0` until cases are built.
3. **(server)** File 76 `/admin/approvals` lists the waiting counselors (name, email, campus, date) with *Approve* and *Reject* ([flow 09](09-counselor-approval.md)).
4. No admin screen loads conversation text.

**Counselor**
1. **(server)** File 77 `CounselorLayout` calls `requireRole(["COUNSELOR"])`. A counselor who is not yet approved never gets here: `requireRole` sends them to `/pending` ([flow 10](10-page-guard.md)).
2. **(server)** File 78 `/counselor` shows the dashboard design with empty states: zero open cases, "No active cases right now", a flat "Cases per week" chart. Real numbers come with the case feature (Step 22 and later).

**Also built:** counselor cases and alerts ([23](23-counselor-cases-and-alerts.md)), on-call roster ([25](25-on-call-roster.md)), helplines ([24](24-help-page-and-helplines.md)), prompts ([26](26-prompts-admin.md)), settings and account pages ([28](28-student-account.md)).
