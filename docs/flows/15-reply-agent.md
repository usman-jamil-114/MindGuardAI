# 15. The reply agent (what the student reads)

**Starts at:** File 27 `sendMessage`, after risk and mood are saved · **Ends at:** the reply saved as an `ASSISTANT` message

Files: 23 `lib/ai/reply.ts`, 18 `lib/ai/client.ts`, 25 `lib/chat/messages.ts`.

1. **(server)** File 23 `replyOrFallback(text, ctx, risk, mood)` calls `generateReply` inside a `try`.
2. **(server)** `generateReply` builds the system prompt from up to three parts:
   - the base personality: warm, calm, 2 to 5 sentences, at most one question, same language as the student (English or Roman Urdu, always in Latin letters), never diagnose, never write phone numbers;
   - `riskInstructions(risk)`: for `HIGH`, take it seriously, no lecture, encourage reaching someone trusted or emergency services if in danger now; for `MEDIUM`, be extra gentle and say support is available; for lower levels nothing is added. the case and alert are handled in [flow 22](22-crisis-escalation-and-cases.md), the reply only says a counselor has been informed on `HIGH`;
   - one mood line (not for `HIGH`).
3. **(server)** It sends the system prompt and the last 20 messages (plus context card and remembered topics, from File 85 `loadContext`) to the AI (temperature 0.7, 25 second timeout, one retry).
4. **(server)** `sanitizeReply` is a safety net on the AI's text:
   - any phone number is replaced by "the numbers shown on your screen" (numbers come only from the app's Help button, never from the AI);
   - any sentence that diagnoses ("you have depression", "you are clinically depressed") is removed.
5. **(server)** An empty answer throws. In that case, or on any other failure, `replyOrFallback` logs the error and returns `FALLBACK_REPLY`: *"That sounds really hard, and it makes sense that you feel this way..."*. A student **never sees an error page** because the AI was down.
6. **(server)** File 25 `saveAssistantReply` saves the reply (encrypted) and moves the conversation's `lastMessageAt` so it jumps to the top of Recents.
7. **(browser)** File 73 gets `{ ok: true, conversationId }`, shows the saved messages and removes the typing dots ([flow 07](07-send-message.md)).

**Memory:** the AI only knows the last 20 messages of **this** conversation. It does not know other conversations or other students. (Example: after "My name is Ali" the next reply can use "Ali".)
