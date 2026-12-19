# 09. Counselor approval

A counselor and a student share the same email domain, so a counselor is **not trusted until an admin approves**.

1. Register as Counselor: flow [01](01-register.md). The role is set on the server in File 14.
2. Verify the email: flow [02](02-verify-email.md). File 9 `afterEmailVerified` sets `PENDING_APPROVAL` and emails every active admin ("a counselor is waiting").
3. The counselor tries to log in: flow [03](03-login.md). File 9 `assertCanLogin` refuses; the browser goes to File 53 `/pending?status=PENDING_APPROVAL` (*"waiting for admin approval"*).
4. **(server)** The admin opens `/admin/approvals`: File 74 `AdminLayout` (`requireRole(["ADMIN"])`) and File 76 `ApprovalsPage` list the waiting counselors.
5. **(server)** The admin presses Approve or Reject: File 16 `lib/admin/approval-actions.ts`, function `decideCounselor`:
   - `requireRole(["ADMIN"])` again (a server action is a public address);
   - finds the counselor with status `PENDING_APPROVAL`; otherwise does nothing;
   - **Approve:** status `ACTIVE`. **Reject:** status `REJECTED` and all their sessions are deleted;
   - emails the counselor with File 4 `sendEmail` (if the email fails, only a log line is written; the decision stays);
   - `revalidatePath` refreshes the admin pages.
6. After approval the counselor logs in and lands on `/counselor` (File 78). After rejection login goes to `/pending?status=REJECTED`.
