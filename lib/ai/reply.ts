// The reply agent: writes the answer the student reads, cleans it, and uses a safe reply if the AI fails.

import "server-only";
import { askAI } from "./client";
import { contextBlock, type StudentContext } from "./context";
import type { MoodResult } from "./mood";
import { promptFor } from "./prompts";
import type { RiskLevel } from "./risk";
import { failedStatus, runRecord, type RunRecord } from "./runs";

const PHONE = /(?:\+?\d[\d\s\-()]{6,}\d)/g;
const DIAGNOSIS =
  /\b(you (have|are suffering from|suffer from) (depression|anxiety disorder|bipolar|ptsd|a disorder)|you are (clinically )?depressed|you have a mental illness)\b/i;

function numberKey(s: string): string {
  const d = s.replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : d;
}

export function sanitizeReply(text: string, allowedNumbers: string[] = []): string {
  const allowed = new Set(allowedNumbers.map(numberKey));
  let out = text
    .replace(/\s*[\u2014\u2013]\s*|\s+-\s+/g, ", ")
    .replace(/[\u2010\u2011\u2012]/g, "-")
    .replace(PHONE, (m) => (allowed.has(numberKey(m)) ? m : "the numbers shown on your screen"));
  if (DIAGNOSIS.test(out)) {
    out = out
      .split(/(?<=[.!?۔])\s+/)
      .filter((sentence) => !DIAGNOSIS.test(sentence))
      .join(" ");
  }
  return out.trim();
}

const SAFE_REPLIES = {
  EN: {
    high: "I'm really glad you told me this. What you're feeling sounds very heavy, and you don't have to carry it alone. A counselor from your campus has been told and may reach out to you. If you're in danger right now, please use the numbers shown on your screen. Can you tell me where you are right now and whether someone is with you?",
    support: "That sounds really hard, and it makes sense that you feel this way. You don't have to sort it all out tonight. Would you like to tell me a little more about what happened?",
  },
  ROMAN_UR: {
    high: "Shukriya ke aap ne mujhe bataya. Jo aap mehsoos kar rahe hain wo bohat bhaari lagta hai, aur aap ko ye akelay nahi uthana. Aap ke campus ke counselor ko bata diya gaya hai, wo aap se rabta kar sakte hain. Agar abhi aap khatre mein hain to screen par diye gaye numbers par call karein. Kya aap bata sakte hain ke abhi aap kahan hain aur koi aap ke saath hai?",
    support: "Ye waqai mushkil lag raha hai, aur aisa mehsoos karna bilkul samajh aata hai. Sab kuch aaj raat hi theek karna zaroori nahi. Kya aap thoda aur batana chahenge ke kya hua?",
  },
} as const;

export function safeReply(language: StudentContext["language"], high: boolean): string {
  return SAFE_REPLIES[language === "ROMAN_UR" ? "ROMAN_UR" : "EN"][high ? "high" : "support"];
}

function instructions(ctx: StudentContext, risk: RiskLevel, mood: MoodResult | null): string {
  const parts = [contextBlock(ctx, false)];
  if (ctx.contextCard) {
    parts.push(
      "The background summary and what we remember come from this student's earlier conversations. Connect your reply to them when it is relevant. If the student asks what has been going on or what has worried them, answer from them in everyday words, and do not invent details they do not contain.",
    );
  }
  if (risk === "HIGH") {
    parts.push(
      "RISK IS HIGH. Respond with warmth first. Take what they said seriously, do not lecture. Tell them a counselor from their campus has been told and may reach out, and that the Help button on their screen has numbers if they are in danger now. Do not write any number or name. Ask one gentle question about their immediate safety (where they are, whether someone is with them). You may use up to 5 sentences.",
    );
  } else if (risk === "MEDIUM") {
    parts.push("Risk is MEDIUM: be especially gentle and check in on how they are coping. Do not push counselors or helplines unless they ask.");
  }
  if (mood && risk !== "HIGH") parts.push(`Mood analysis: predominant emotion ${mood.predominantEmotion}, wellness ${mood.wellnessScore}/10. Never mention the score or the analysis to the student.`);
  const replyLanguage = ctx.language === "ROMAN_UR" ? "Roman Urdu" : "English";
  parts.push(
    `Reply language: ${replyLanguage}. This is the student's saved setting and it overrides the language they write in: even if their message (or earlier messages) are in another language, write your whole reply in ${replyLanguage}. Always use the Latin alphabet. Keep it short.`,
  );
  return parts.join("\n\n");
}

export async function replyOrFallback(
  latest: string,
  ctx: StudentContext,
  risk: RiskLevel,
  mood: MoodResult | null,
): Promise<{ text: string; fallback: boolean; sanitized: boolean; runs: RunRecord[] }> {
  const prompt = await promptFor("CONVERSATION");
  const started = Date.now();
  try {
    const system = `${prompt.system}\n\n${instructions(ctx, risk, mood)}`;
    const { text: raw, usage } = await askAI(system, [...ctx.history, { role: "user", content: latest }], 0.7, 25_000, 1);
    const text = sanitizeReply(raw);
    if (!text) throw new Error("The model returned an empty reply");
    return { text, fallback: false, sanitized: text !== raw, runs: [runRecord("CONVERSATION", 1, prompt.id, usage, { length: text.length, sanitized: text !== raw, fallback: false }, "SUCCESS")] };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[chat] AI reply failed:", msg);
    return {
      text: safeReply(ctx.language, risk === "HIGH"),
      fallback: true,
      sanitized: false,
      runs: [runRecord("CONVERSATION", 1, prompt.id, { latencyMs: Date.now() - started }, { fallback: true }, failedStatus(msg), msg)],
    };
  }
}
