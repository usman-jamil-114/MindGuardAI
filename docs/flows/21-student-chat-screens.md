# 21. The student chat screens (Recents, New chat, starters)

**Starts at:** `/chat`

Files: 67 `app/(student)/layout.tsx`, 69 `chat/page.tsx`, 70 `chat/new/page.tsx`, 71 `chat/[id]/page.tsx`, 72 `conversation-list.tsx`, 73 `chat-thread.tsx`, 26 `queries.ts`.

1. **(server)** File 67 (layout) calls `requireRole(["STUDENT"])`, reads the student's study details for the registration line (for example `FA23-BSE-044`) and File 26 `listConversations` (newest first, titles decrypted). It draws the sidebar: *New chat*, *Recents* (File 72) and the student's name with the log-out button.
2. **(server)** File 69 `/chat` greets the student by first name and shows four starter buttons.
3. **(browser)** A starter is a link to `/chat/new?q=<text>`. File 70 passes `q` to File 73 as `initialQuery`, and File 73 sends it as the first message automatically (once).
4. **(browser)** *New chat* opens `/chat/new` with an empty thread. **Nothing is saved until the first message is sent**, so there are no empty conversations.
5. **(browser)** After the first reply File 73 moves to `/chat/<id>` (`router.replace`). `router.refresh()` reloads the layout, so the new conversation appears in Recents without a manual reload.
6. **(browser)** File 72 can be folded (remembered in the browser as `mg_recents_open`), has *All* / *Flagged only* tabs (flagged = a conversation that once had a `MEDIUM` or `HIGH` message, shown with a red dot) and shows the time in Pakistan time (`Asia/Karachi`).
7. **(server)** File 71 opens one conversation ([flow 08](08-open-conversation.md)).

**Behaviour of the message box (File 73):** Enter sends, Shift+Enter makes a new line, the box grows up to 160 pixels, 2000 characters at most, the newest message scrolls into view unless the reader scrolled up, and the box takes focus when a chat opens. If sending fails, the typed text comes back into the box with the error.

**Also built:** deleting a conversation ([27](27-delete-conversation.md)), the Help page ([24](24-help-page-and-helplines.md)) and the crisis banner ([22](22-crisis-escalation-and-cases.md)).
