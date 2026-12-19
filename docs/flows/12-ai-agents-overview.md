# 12. The AI agents: the big picture

**Starts at:** a student presses Send · **Ends at:** the reply is saved

MindGuard has **three AI agents**. They are three separate "jobs" given to the same AI service (OpenRouter or any OpenAI-compatible service, set in `.env`). Each job has its own instructions (a *system prompt*) and returns its own kind of answer.

| Agent | File | Question it answers | Returns | If it fails |
|---|---|---|---|---|
| **Crisis agent** | 21 `lib/ai/crisis.ts` (+ 19 risk rules, 20 keywords) | How dangerous is this message? | `NONE`, `LOW`, `MEDIUM` or `HIGH` | counts as `MEDIUM` (never "safe") |
| **Mood agent** | 22 `lib/ai/mood.ts` | What is the student feeling? | emotions, wellness 1 to 10, severity, symptoms | returns `null`, chat carries on |
| **Reply agent** | 23 `lib/ai/reply.ts` | What should MindGuard say? | the text the student reads | safe fallback message |

All three use File 18 `lib/ai/client.ts` (the connection and the model name) and File 17 `lib/ai/types.ts` (one conversation turn: `{ role, content }`).

## The order inside `sendMessage` (File 27)

```
student's message
      |
      v
1. save the message (encrypted)                 File 25 saveStudentMessage
2. load the last 20 messages = AI memory        File 85 loadContext
      |
      +--------------------+---------------------+     <- at the SAME time
      v                                          v
3a. Crisis agent -> risk level           3b. Mood agent -> mood
      +--------------------+---------------------+
      v
4. save risk + mood                             File 25 saveAssessment
5. Reply agent (knows risk and mood) -> text    File 23 replyOrFallback
6. save the reply (encrypted)                   File 25 saveAssistantReply
```

Why this order:
- The message is saved **first**, so it is never lost even if the AI is down.
- The crisis and mood agents run **in parallel** (`Promise.all`), so the student waits for the slower one, not for both.
- The reply agent runs **last** because it needs the risk and the mood to choose its tone.
- None of the three agents can crash the chat: each one catches its own errors.

Each agent has its own flow file: [13 crisis](13-crisis-agent.md), [14 mood](14-mood-agent.md), [15 reply](15-reply-agent.md). How messages are stored is in [16](16-message-storage-encryption.md).

## Settings in `.env` that change the agents
| Setting | Meaning |
|---|---|
| `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL` | which AI service and model to use |
| `CRISIS_PASSES` | how many crisis checks (1 to 3, default 3) |
| `CRISIS_TIMEOUT_MS` | how long to wait for one crisis check (default 10 000) |
| `SHOW_DEBUG=1` | shows `[risk: ...]` and `[mood: ...]` labels under the student's messages (testing only) |

**After a `HIGH` message:** a case is opened and the on-call counselors are alerted ([flow 22](22-crisis-escalation-and-cases.md)). The prompts come from the database ([flow 26](26-prompts-admin.md)) and the agents also get the student's memory ([flow 29](29-memory-and-context-card.md)).
