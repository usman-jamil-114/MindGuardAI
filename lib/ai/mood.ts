// The mood agent: asks the AI for emotions, a wellness score (1 to 10), severity and symptoms.

import "server-only";
import { askForJson } from "./client";
import { contextBlock, type StudentContext } from "./context";
import { promptFor } from "./prompts";
import { failedStatus, runRecord, type RunRecord } from "./runs";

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

const JSON_SHAPE = `Return ONLY one valid JSON object (double quotes, no comments, no trailing commas, no text around it). Example of the exact shape:
{"emotions": [{"name": "stress", "intensity": 0.7}], "predominantEmotion": "stress", "sentiment": "NEGATIVE", "wellnessScore": 4, "severity": "MILD", "symptoms": ["trouble sleeping"], "depressionCategory": null}
Rules: at most 6 emotions; intensity is between 0 and 1; sentiment is POSITIVE, NEUTRAL or NEGATIVE; wellnessScore is a whole number from 1 to 10; severity is NONE, MILD, MODERATE or SEVERE; depressionCategory is a string or null.`;

function checkAnswer(d: Record<string, unknown>): MoodResult {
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

export async function analyseMood(latest: string, ctx: StudentContext): Promise<{ mood: MoodResult | null; runs: RunRecord[] }> {
  const prompt = await promptFor("MOOD");
  const system = `${prompt.system}\n\n${JSON_SHAPE}`;
  const user = `${contextBlock(ctx)}\n\nLatest student message:\n"""${latest}"""`;
  const started = Date.now();
  try {
    const { data: mood, usage } = await askForJson(system, user, 0.3, 15_000, checkAnswer);
    console.log(`[mood] ${mood.predominantEmotion}, ${mood.sentiment}, wellness ${mood.wellnessScore}/10, ${mood.severity}`);
    return { mood, runs: [runRecord("MOOD", 1, prompt.id, usage, mood, "SUCCESS")] };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[mood] analysis failed:", msg);
    return { mood: null, runs: [runRecord("MOOD", 1, prompt.id, { latencyMs: Date.now() - started }, null, failedStatus(msg), msg)] };
  }
}
