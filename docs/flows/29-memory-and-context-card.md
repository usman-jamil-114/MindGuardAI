# 29. Memory: mood trend, remembered topics and the context card

**Starts at:** a message is answered or a conversation is deleted · **Ends at:** a new context card (only if something changed)

Files: 87 `lib/ai/memory.ts`, 85 `lib/ai/context.ts`.

1. **(server)** `sendMessage` runs `after(() => refreshMemory(studentId))`, after the reply is sent. It needs no AI and no prompt.
2. **(server)** It takes the mood records of the last 14 days, groups them by day (Pakistan time, UTC+5) and averages the wellness score per day. With at least 3 days: `IMPROVING`, `STABLE` or `DECLINING` (`moodTrend`).
3. **(server)** A symptom seen at least **2 times** becomes a `MemoryItem` ("trigger"). Items are re-built from the data, so deleting a conversation removes what came only from it.
4. **(server)** It writes a short plain sentence ("N conversations ... mood has been stable; they most often felt stress.") and saves a **new `ContextCard` version only when the text or the trend changes**.
5. **(server)** File 85 `loadContext` gives the three agents the context card, the remembered topics, the reply language and the campus helplines. The crisis agent uses it to read a message in context; the counselor's case page shows the card as "Background summary"; the dashboard counts students whose latest card says `DECLINING`.
