// File 22 — lib/ai/mood.ts
// What it does: the mood agent. It asks the AI for the emotions, a wellness score (1 to 10), a severity and possible
// symptoms of the latest message. If the AI fails, it returns no mood and the chat carries on.

import "server-only";
import { aiClient, aiModel } from "./client";
import { contextBlock, type StudentContext } from "./context";
import { promptFor } from "./prompts";
import { runRecord, type RunRecord } from "./runs";

const SENTIMENTS = ["POSITIVE", "NEUTRAL", "NEGATIVE"] as const;
const SEVERITIES = ["NONE", "MILD", "MODERATE", "SEVERE"] as const;

export type MoodResult = {
  emotions: { name: string; intensity: number }[];
  predominantEmotion: string;
  sentiment: (typeof SENTIMENTS)[number];
  wellnessScore: number;
  severity: (typeof SEVERITIES)[number];
  symptoms: string[];
  depressionCategory: string | null;
};

/** The answer shape the AI must return. Added in code so an edited prompt can never break it. */
const JSON_SHAPE = `Return ONLY one valid JSON object (double quotes, no comments, no trailing commas, no text around it). Example of the exact shape:
{"emotions": [{"name": "stress", "intensity": 0.7}], "predominantEmotion": "stress", "sentiment": "NEGATIVE", "wellnessScore": 4, "severity": "MILD", "symptoms": ["trouble sleeping"], "depressionCategory": null}
Rules: at most 6 emotions; intensity is between 0 and 1; sentiment is POSITIVE, NEUTRAL or NEGATIVE; wellnessScore is a whole number from 1 to 10; severity is NONE, MILD, MODERATE or SEVERE; depressionCategory is a string or null.`;

/** Checks the model's JSON and fixes small problems. Throws if it cannot be trusted. */
function parseMood(raw: string): MoodResult {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("the model did not return JSON");
  const d = JSON.parse(match[0]) as Record<string, unknown>;

  const sentiment = String(d.sentiment);
  const severity = String(d.severity);
  if (!(SENTIMENTS as readonly string[]).includes(sentiment)) throw new Error("unknown sentiment");
  if (!(SEVERITIES as readonly string[]).includes(severity)) throw new Error("unknown severity");

  const wellnessScore = Math.round(Number(d.wellnessScore));
  if (!Number.isFinite(wellnessScore) || wellnessScore < 1 || wellnessScore > 10) throw new Error("wellnessScore must be 1 to 10");

  const predominantEmotion = String(d.predominantEmotion ?? "").trim();
  if (!predominantEmotion) throw new Error("missing predominantEmotion");

  const emotions = (Array.isArray(d.emotions) ? d.emotions : [])
    .map((e) => e as { name?: unknown; intensity?: unknown })
    .filter((e) => typeof e.name === "string" && e.name.trim() !== "")
    .map((e) => ({ name: String(e.name).trim(), intensity: Math.min(1, Math.max(0, Number(e.intensity) || 0)) }))
    .slice(0, 6);

  const symptoms = (Array.isArray(d.symptoms) ? d.symptoms : []).map(String).filter(Boolean).slice(0, 10);
  const category = typeof d.depressionCategory === "string" ? d.depressionCategory.trim() : "";

  return {
    emotions,
    predominantEmotion,
    sentiment: sentiment as MoodResult["sentiment"],
    wellnessScore,
    severity: severity as MoodResult["severity"],
    symptoms,
    depressionCategory: category || null,
  };
}

/**
 * Mood of the latest student message. Never throws: if the analysis fails we return mood = null and the chat carries on
 * without a mood record. `runs` always holds the record of the call, for the AgentRun table.
 */
export async function analyseMood(latest: string, ctx: StudentContext): Promise<{ mood: MoodResult | null; runs: RunRecord[] }> {
  const prompt = await promptFor("MOOD");
  const started = Date.now();
  try {
    /** One call to the AI and the parsing of its answer. */
    const ask = async () => {
      const res = await aiClient().chat.completions.create(
        {
          model: aiModel(),
          temperature: 0.3,
          max_tokens: 1500,
          messages: [
            { role: "system", content: `${prompt.system}\n\n${JSON_SHAPE}` },
            { role: "user", content: `${contextBlock(ctx)}\n\nLatest student message:\n"""${latest}"""` },
          ],
        },
        { timeout: 15_000, maxRetries: 0 },
      );
      return { res, mood: parseMood(res.choices[0]?.message?.content ?? "") };
    };
    let answer;
    try {
      answer = await ask();
    } catch (error) {
      // The model sometimes returns broken JSON: ask once more. A timeout is not retried.
      if (error instanceof SyntaxError || /did not return JSON/.test(String((error as Error)?.message))) answer = await ask();
      else throw error;
    }
    const { res, mood } = answer;
    console.log(`[mood] ${mood.predominantEmotion}, ${mood.sentiment}, wellness ${mood.wellnessScore}/10, ${mood.severity}`);
    const usage = { model: res.model ?? aiModel(), tokensIn: res.usage?.prompt_tokens ?? 0, tokensOut: res.usage?.completion_tokens ?? 0, latencyMs: Date.now() - started };
    return { mood, runs: [runRecord("MOOD", 1, prompt.id, usage, mood, "SUCCESS")] };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[mood] analysis failed:", msg);
    return { mood: null, runs: [runRecord("MOOD", 1, prompt.id, { latencyMs: Date.now() - started }, null, /timed? ?out|aborted/i.test(msg) ? "TIMEOUT" : "FAILED", msg)] };
  }
}
