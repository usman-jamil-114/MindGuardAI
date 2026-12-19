# 08. Open a conversation

**Starts at:** `/chat/<id>`

1. **(server)** File 58 `app/chat/layout.tsx`, function `ChatLayout`: `requireRole(["STUDENT"])` and File 26 `listConversations` for the list on the left (titles decrypted).
2. **(server)** File 62 `app/chat/[id]/page.tsx`, function `ConversationPage`: calls File 26 `getConversation(user.id, id)`.
3. **(server)** `getConversation` searches `{ id, studentId }` **in the same database query**. A conversation of another student is simply not found, so the page shows 404 (not "forbidden", so nobody can learn that the id exists). Messages are decrypted with File 24 `decrypt`.
4. **(browser)** File 73 shows the bubbles. Only when the server has `SHOW_DEBUG=1`, the risk and mood labels appear under the student's messages (for testing). They are off by default.
