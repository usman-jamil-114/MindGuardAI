// File 18 — lib/ai/client.ts
// What it does: creates the AI connection (any OpenAI-compatible service, such as OpenRouter) and says which model to use.
// All three agents (crisis, mood, reply) share it.

import "server-only";
import OpenAI from "openai";

/** The model name from .env (OPENAI_MODEL), with a safe default. */
export function aiModel(): string {
  return process.env.OPENAI_MODEL || "gpt-4o-mini";
}

/** The AI client. Created when needed, so a missing key does not crash the whole app at start-up. */
export function aiClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set");
  return new OpenAI({ apiKey, baseURL: process.env.OPENAI_BASE_URL || undefined });
}
