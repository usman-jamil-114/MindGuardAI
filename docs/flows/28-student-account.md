# 28. Student account page

**Starts at:** the student opens `/account` · **Ends at:** a change is saved

Files: 106 `app/(student)/account/page.tsx`, 107–113 `components/account/*`, 89 `lib/auth/profile-actions.ts`, 90 `lib/auth/consent-actions.ts`, 91 `lib/auth/emergency-contact.ts`, 92 `lib/auth/language-actions.ts`.

| Part | What happens |
|---|---|
| Email, campus, registration | Read only. |
| Name | `saveName` (2–80 letters). The chat greets the first word. |
| Reply language | English or Roman Urdu (`setReplyLanguage`). It changes only the language of the **AI's reply**; the screens stay in English. |
| Phone | `savePhone` (+923001234567 style). Saved **encrypted**. A counselor sees it only while the case is active. |
| Emergency contact | `saveEmergencyContact`: name, relation, phone, saved as encrypted JSON. All empty = remove. |
| Consents | `setConsent` adds a **new row** (the table is append-only). Withdrawing a required consent **pauses the chat**: the box is disabled and `sendMessage` refuses. Giving it back resumes. |
| Password | Better Auth `changePassword`; other devices are signed out. Not shown for Google accounts. |

Staff accounts (counselor settings, admin account) show only the password block (File 111).
