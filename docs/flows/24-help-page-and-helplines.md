# 24. The Help page and the helplines

**Starts at:** anyone opens `/help` · **Ends at:** a list of numbers read from the database

Files: 105 `app/help/page.tsx`, 104 `components/shell/help-button.tsx`, 123 `app/admin/helplines/page.tsx`, 127 `components/admin/helpline-row.tsx`, 97 `lib/admin/helpline-actions.ts`, 26 `lib/chat/queries.ts` (`helplinesFor`).

1. **(server)** `/help` is open to everyone, even without login. It reads `KnowledgeRecord` rows of type `HELPLINE` that are **active** and either for all campuses (`campusId` empty) or for the user's campus, plus the `GUIDANCE` texts.
2. **No phone number is written in the code.** The seed adds Rescue 1122. Admins manage the rest.
3. **(browser)** The red "Get help now" button (File 104) is in every student screen, the landing page and the top bar.
4. **(server)** Admin page `/admin/helplines` (File 123): add a helpline (name, number 3–15 digits, short text, one campus or all), edit it in place, hide/show it, delete it (asks to confirm), or press "Add as helpline" next to an active counselor who has a phone number (record id `counselor-helpline-<id>`). Every change writes the audit row `KNOWLEDGE_CHANGED`.
5. **(server)** The same list feeds the crisis banner, the 429 "too fast" message, the AI's allowed numbers and the AI's context (so the reply only quotes real numbers).
6. **Overview warning:** if no helpline exists for a campus, `/admin` shows "No helplines added".
