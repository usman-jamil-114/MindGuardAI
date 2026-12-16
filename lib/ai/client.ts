// The one place that talks to the AI (OpenRouter); the crisis, mood and reply agents all use it.

import "server-only";
import OpenAI from "openai";
import type { ChatTurn } from "./types";

export function aiModel(): string {
  return process.env.OPENAI_MODEL || "gpt-4o-mini";
}

export function aiClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set");
  return new OpenAI({ apiKey, baseURL: process.env.OPENAI_BASE_URL || undefined });
}


export async function askAI(system: string, chat: ChatTurn[], temperature: number, timeoutMs: number, retries = 0) {
  const started = Date.now();
  const res = await aiClient().chat.completions.create(
    { model: aiModel(), temperature, max_tokens: 1500, messages: [{ role: "system", content: system }, ...chat] },
    { timeout: timeoutMs, maxRetries: retries },
  );
  const text = res.choices[0]?.message?.content?.trim() ?? "";
  const usage = { model: res.model ?? aiModel(), tokensIn: res.usage?.prompt_tokens ?? 0, tokensOut: res.usage?.completion_tokens ?? 0, latencyMs: Date.now() - started };
  return { text, usage };
}

export async function askForJson<T>(system: string, user: string, temperature: number, timeoutMs: number, check: (data: Record<string, unknown>) => T) {
  for (let attempt = 1; ; attempt++) {
    const { text, usage } = await askAI(system, [{ role: "user", content: user }], temperature, timeoutMs);
    try {
      const json = text.match(/\{[\s\S]*\}/);
      if (!json) throw new Error("the model did not return JSON");
      return { data: check(JSON.parse(json[0])), usage };
    } catch (error) {
      if (attempt === 2) throw error;
    }
  }
}
