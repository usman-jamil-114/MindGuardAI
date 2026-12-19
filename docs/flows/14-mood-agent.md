# 14. The mood agent

**Starts at:** File 27 `sendMessage` calls `analyseMood(text, ctx)` (at the same time as the crisis agent) · **Ends at:** a `MoodRecord` row, or nothing

Files: 22 `lib/ai/mood.ts`, 18 `lib/ai/client.ts`, 25 `lib/chat/messages.ts`.

1. **(server)** File 22 `analyseMood` builds the same text as the crisis agent (6 earlier messages + the latest one).
2. **(server)** It asks the AI (temperature 0.3, 15 second timeout) with the mood instructions. The AI must answer with JSON:
   - `emotions`: up to 6 emotions, each with an intensity from 0 to 1;
   - `predominantEmotion` (the strongest one) and `sentiment` (`POSITIVE`, `NEUTRAL`, `NEGATIVE`);
   - `wellnessScore`: 1 (very low) to 10 (very good);
   - `severity`: `NONE`, `MILD`, `MODERATE`, `SEVERE`;
   - `symptoms` (plain words) and `depressionCategory` (the closest pattern; **a pattern, not a diagnosis**).
3. **(server)** `parseMood` checks the JSON and fixes small problems (intensities clamped to 0..1, at most 6 emotions and 10 symptoms). It **throws** on an unknown sentiment or severity, a wellness score outside 1..10, or a missing predominant emotion.
4. **(server)** If anything fails, `analyseMood` logs `[mood] analysis failed` and returns **`null`**. It never throws: no mood record is just a missing data point, the chat still works.
5. **(server)** File 25 `saveAssessment` creates one `MoodRecord` row for the message (table `MoodRecord`, File 1), in the same transaction that saves the risk level.

**Where the result is used**
- The reply agent gets one line, for example "predominant emotion anxiety, wellness 3/10", to choose its tone. It is told never to mention the score ([flow 15](15-reply-agent.md)). For a `HIGH` risk the mood line is left out so the safety instructions are not diluted.
- With `SHOW_DEBUG=1` the chat shows `[mood: anxiety, 3/10, MILD]` under the student's message (File 73).
- Later steps (mood trends, counselor dashboard) will read the `MoodRecord` rows. The counselor dashboard shows empty numbers for now.
