# 26. Prompt versions (admin) and agent run records

**Starts at:** an admin opens `/admin/prompts` · **Ends at:** the agents use a new active prompt

Files: 125 `app/admin/prompts/page.tsx`, 126 `components/admin/action-form.tsx`, 99 `lib/admin/prompt-actions.ts`, 84 `lib/ai/prompts.ts`, 86 `lib/ai/runs.ts`, 101 `prisma/seed-prompts.ts`.

1. **(server)** The seed saves version 1 of the prompts of the three agents (Crisis, Mood, Reply) as the **active** versions. The old project's wording is used.
2. **(server)** File 84 `promptFor(agent)` reads the active `PromptVersion` (cached for 60 seconds) and **always adds a fixed safety layer from code** at the end, so an admin cannot remove the safety rules. If the database has none, a built-in default is used.
3. **(browser → server)** `/admin/prompts` has a tab per agent. "Save as new version" (`createPromptVersion`) saves a new **inactive** version. Old versions are never changed.
4. **(server)** "Activate" (`activatePrompt`) switches the active version in one transaction (a partial unique index allows only one active version per agent), clears the prompt cache (`clearPromptCache`) so the next message already uses it, and writes the audit row `PROMPT_ACTIVATED`.
5. **(server)** Every AI call is saved by File 86 `saveRuns` as an `AgentRun`: agent, pass, prompt version, model, tokens in/out, time, status and output. The page shows "N runs" per version. `saveRuns` never throws, so a logging problem cannot break a chat.
