# 16. How messages are stored and encrypted

**Applies to:** every message and every conversation title

Files: 24 `lib/chat/crypto.ts`, 25 `lib/chat/messages.ts`, 26 `lib/chat/queries.ts`, table `Message` and `Conversation` in File 1.

**Writing**
1. **(server)** File 25 `saveStudentMessage` calls File 24 `encrypt(text)` **before** the text goes to the database. The same is done for the AI reply (`saveAssistantReply`) and for the conversation title (the first 40 characters of the first message).
2. **(server)** `encrypt` uses **AES-256-GCM** with the 32-byte secret `FIELD_ENCRYPTION_KEY` from `.env`. For every message it creates a new random `iv` and stores `v1:<iv>:<tag>:<ciphertext>` (each part in base64). The `tag` proves the text was not changed. Because the `iv` is random, the same words never look the same twice.
3. The database therefore holds only locked text. Someone who reads the database (an admin, a stolen backup) sees `v1:...` and nothing readable.

**Reading**
1. **(server)** File 26 `getConversation` and `listConversations`, and File 25 `loadHistory`, call `decrypt` on the way **out**. `decrypt` throws if the key is wrong or the stored text was changed.
2. Decrypting happens only on the server, in pages and actions that first check who is asking ([flow 10](10-page-guard.md)). The browser receives plain text for that student's own conversations only.

**Who can read what**
- A student: only their own conversations. File 26 puts `studentId` inside the database query (`where: { id, studentId }`), so another student's id gives "not found" (see [flow 08](08-open-conversation.md)).
- Admin screens never load message text.
- The AI service receives the decrypted recent messages to answer; this is the one place where text leaves the server.

**If the key is lost** the messages cannot be read again. Keep `FIELD_ENCRYPTION_KEY` safe and never put it in Git.

**What is not encrypted:** risk levels, mood numbers (wellness, severity, emotions) and timestamps, so the app can sort, flag and chart without unlocking the text.
