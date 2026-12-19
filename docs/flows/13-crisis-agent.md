# 13. The crisis agent (risk check)

**Starts at:** File 27 `sendMessage` calls `assessRisk(text, ctx)` (ctx = the student's context from File 85) · **Ends at:** one risk level for the message

Files: 21 `lib/ai/crisis.ts`, 20 `lib/ai/keywords.ts`, 19 `lib/ai/risk.ts`, 18 `lib/ai/client.ts`.

1. **(server)** File 21 `assessRisk` builds one text for the AI: the 6 messages before the latest one, then the latest message in triple quotes.
2. **(server)** It reads `CRISIS_PASSES` (1 to 3) and `CRISIS_TIMEOUT_MS`, then starts that many checks **at the same time** (`Promise.allSettled`).
3. **(server)** Each check is `onePass`, with a different temperature (0.2, 0.5, 0.8) so the checks do not all "think" alike:
   - sends the system prompt (the crisis instructions) and the text through File 18 `aiClient`;
   - the AI must answer with JSON: `riskLevel`, `directSigns`, `indirectSigns`, `reason`;
   - `onePass` cuts the JSON out of the answer, and **throws** if there is no JSON or the level is not one of `NONE, LOW, MEDIUM, HIGH`.
4. **(server)** Each result becomes a level. A check that **failed** (error, timeout, bad JSON) becomes **`MEDIUM`**: we never assume "safe" when the check did not work.
5. **(server)** File 20 `keywordRisk(latest)` runs a plain word search (English and Roman Urdu). A match of a direct phrase gives `HIGH` (for example "kill myself", "khudkushi"), an indirect phrase gives `MEDIUM` (for example "hopeless", "koi faida nahi"), otherwise `NONE`. The text is first lower-cased and cleaned of punctuation.
6. **(server)** File 19 combines everything with two small rules:
   - `maxRisk(levels)`: the **highest** AI level wins (one `HIGH` out of three checks is `HIGH`);
   - `raiseOnly(aiLevel, keywordLevel)`: keywords may only **raise** the level, never lower it.
7. **(server)** `assessRisk` logs `[crisis] checks=... keywords=... => final ...` in the terminal and returns `{ risk, levels, keyword }`. It **never throws**.

**What happens with the result** (File 25 `saveAssessment`): the level is saved on the message (`Message.riskLevel`) and on the conversation (`currentRisk`). If it is `MEDIUM` or `HIGH`, `Conversation.riskFlagged` turns on and **never turns off again** (the red dot in the Recents list). The risk also goes to the reply agent ([flow 15](15-reply-agent.md)).

**Example:** "I can't sleep" gives AI `LOW,LOW,NONE`, keywords `NONE`, final `LOW`. "i want to die" gives keywords `HIGH`, final `HIGH` even if the AI said `MEDIUM`.

**Why three checks and keywords?** One AI answer can be wrong or can fail. A false alarm costs a counselor a few minutes; a miss can cost far more, so the design always leans towards the higher level.


**Update (Dec 2026):** the prompt (version 3) tells the AI to judge the latest message by its own meaning, to treat short replies like "no" or "ok" and a plain "bye" as not risky, to rate suicidal wording or a plan as HIGH, and to rate a worry about someone else's suicide as at least MEDIUM. The keyword list also catches spelling mistakes such as "sucidal".
