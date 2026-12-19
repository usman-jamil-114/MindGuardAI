# 07. Send a chat message

**Starts at:** `/chat` or `/chat/<id>` · **Ends at:** the new messages on the screen

1. **(browser)** File 73 `components/chat/chat-thread.tsx`, function `send`. The message shows at once and the three typing dots appear.
2. **(server)** File 27 `lib/chat/actions.ts`, function `sendMessage`:
   1. File 12 `requireRole(["STUDENT"])`. The user comes from the session, never from the form.
   2. Checks the text: not empty, at most 2000 characters.
   3. `hasChatConsent` (File 26): the three required consents must be given, otherwise *"Chat is paused..."*.
   4. **Flood guard:** more than 30 student messages in 10 minutes gives an error **with the campus helplines**.
   5. File 25 `saveStudentMessage`: saves the message **first**, encrypted. A new conversation gets a title (first 60 characters, encrypted). An existing one must belong to this student and not be deleted.
   6. File 85 `loadContext`: the student's first name, reply language, context card, remembered topics, the last 10 messages and the helplines (the helplines are for the screen banner only; the reply AI is never given them).
   7. **At the same time** (`Promise.all`): File 21 `assessRisk` (flow 13) and File 22 `analyseMood` (flow 14). If the risk check itself breaks, the message counts as `MEDIUM` and helplines are shown.
   8. File 25 `saveAssessment` (risk on message and conversation, mood record) and File 86 `saveRuns` (one `AgentRun` per AI call).
   9. **HIGH risk:** File 88 `escalate` opens or reuses the case and alerts the on-call counselors in the app, with no email ([flow 22](22-crisis-escalation-and-cases.md)).
   10. File 23 `replyOrFallback` (flow 15): the reply knows risk, mood, memory and language; `sanitizeReply` removes every phone number (the app shows the verified helplines itself). If the AI fails, a safe fallback (English or Roman Urdu) with the helplines is used.
   11. File 25 `saveAssistantReply`; then `after(refreshMemory)` rebuilds the mood trend and context card ([flow 29](29-memory-and-context-card.md)); `revalidatePath` refreshes `/chat`.
   12. Returns `{ ok, conversationId, risk, banner, caseState, helplines }`.
3. **(browser)** File 73: if `banner` is true the crisis banner shows (File 102). `banner` is true only when this message is MEDIUM or HIGH (an open case, an older risky message or an AI failure no longer bring it back, and it is not shown when a chat is opened); a new conversation goes to `/chat/<id>`, an existing one calls `router.refresh()`. The temporary copy of the message is dropped when the real messages arrive.

**More detail:** the three agents are explained in [12](12-ai-agents-overview.md) to [15](15-reply-agent.md); storage and encryption in [16](16-message-storage-encryption.md).

**The AI is never allowed to invent a phone number or to claim an action that did not happen.**
