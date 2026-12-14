// File 21 — lib/ai/crisis.ts
// What it does: the crisis agent. It asks the AI 1 to 3 times how risky the latest message is (using the saved prompt, the
// context card and the recent messages), adds the keyword check, and returns the final risk level (highest wins; a
// failed check counts as MEDIUM). It also returns what a counselor needs to see: warning signs and each check's reason.

import "server-only";
import { aiClient, aiModel } from "./client";
import type { StudentContext } from "./context";
import { contextBlock } from "./context";
import { keywordRisk } from "./keywords";
import { promptFor } from "./prompts";
import { maxRisk, raiseOnly, RISK_LEVELS, type RiskLevel } from "./risk";
import { runRecord, type RunRecord } from "./runs";

/** The answer shape the AI must return. Added in code so an edited prompt can never break it. */
const JSON_SHAPE = `Return ONLY a JSON object, with no other text, in exactly this shape:
{"riskLevel": "NONE" | "LOW" | "MEDIUM" | "HIGH", "directSigns": [string], "indirectSigns": [string], "reason": "one or two sentences for the counselor"}`;

const TEMPERATURES = [0.2, 0.5, 0.8]; // each check "thinks" a little differently

/** What one successful check said. */
export interface CrisisOutput {
  riskLevel: RiskLevel;
  directSigns: string[];
  indirectSigns: string[];
  reason: string;
}

/** The result of one check (it worked, or it failed with an error). */
export interface CrisisPass {
  pass: number;
  ok: boolean;
  output?: CrisisOutput;
  error?: string;
}

/** Reads CRISIS_PASSES (1 to 3 checks, default 3) and CRISIS_TIMEOUT_MS (default 10 s) from .env. */
function settings() {
  const passes = Math.round(Number(process.env.CRISIS_PASSES));
  const timeout = Number(process.env.CRISIS_TIMEOUT_MS);
  return {
    passes: Number.isFinite(passes) && passes >= 1 ? Math.min(passes, 3) : 3,
    timeoutMs: Number.isFinite(timeout) && timeout > 0 ? timeout : 10_000,
  };
}

/** One AI call and its parsing. Throws if the answer is missing, late or not valid. */
async function askOnce(system: string, user: string, temperature: number, timeoutMs: number) {
  const started = Date.now();
  const res = await aiClient().chat.completions.create(
    {
      model: aiModel(),
      temperature,
      max_tokens: 1500,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    },
    { timeout: timeoutMs, maxRetries: 0 },
  );
  const raw = res.choices[0]?.message?.content ?? "";
  const match = raw.match(/\{[\s\S]*\}/); // the JSON object, even if the model added words around it
  if (!match) throw new Error("the model did not return JSON");
  const data = JSON.parse(match[0]) as Partial<CrisisOutput>;
  if (!RISK_LEVELS.includes(data.riskLevel as RiskLevel)) throw new Error("the model returned an unknown riskLevel");
  const list = (v: unknown) => (Array.isArray(v) ? v.map(String).filter(Boolean).slice(0, 8) : []);
  const output: CrisisOutput = {
    riskLevel: data.riskLevel as RiskLevel,
    directSigns: list(data.directSigns),
    indirectSigns: list(data.indirectSigns),
    reason: String(data.reason ?? ""),
  };
  const usage = { model: res.model ?? aiModel(), tokensIn: res.usage?.prompt_tokens ?? 0, tokensOut: res.usage?.completion_tokens ?? 0, latencyMs: Date.now() - started };
  return { output, usage };
}

/** One independent AI check. If the answer was not valid JSON (the model sometimes slips), it asks once more; a timeout is not retried. */
async function onePass(system: string, user: string, temperature: number, timeoutMs: number) {
  try {
    return await askOnce(system, user, temperature, timeoutMs);
  } catch (error) {
    if (error instanceof SyntaxError || /did not return JSON|unknown riskLevel/.test(String((error as Error)?.message))) {
      return askOnce(system, user, temperature, timeoutMs);
    }
    throw error;
  }
}

/**
 * Risk of the latest student message. Highest level wins, keywords only raise it, and a failed check counts as MEDIUM.
 * Never throws.
 */
export async function assessRisk(latest: string, ctx: StudentContext) {
  const { passes: passCount, timeoutMs } = settings();
  const prompt = await promptFor("CRISIS");
  const system = `${prompt.system}\n\n${JSON_SHAPE}`;
  const user = `${contextBlock(ctx)}\n\n${ctx.knowledge}\n\nLatest student message:\n"""${latest}"""`;

  const results = await Promise.allSettled(TEMPERATURES.slice(0, passCount).map((t) => onePass(system, user, t, timeoutMs)));

  const passes: CrisisPass[] = [];
  const runs: RunRecord[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") {
      console.log(`[crisis] check ${i + 1}: ${r.value.output.riskLevel} - ${r.value.output.reason}`);
      passes.push({ pass: i + 1, ok: true, output: r.value.output });
      runs.push(runRecord("CRISIS", i + 1, prompt.id, r.value.usage, r.value.output, "SUCCESS"));
    } else {
      const msg = String(r.reason?.message ?? r.reason);
      console.error(`[crisis] check ${i + 1} FAILED, counted as MEDIUM:`, msg);
      passes.push({ pass: i + 1, ok: false, error: msg });
      runs.push(runRecord("CRISIS", i + 1, prompt.id, {}, null, /timed? ?out|aborted/i.test(msg) ? "TIMEOUT" : "FAILED", msg));
    }
  });

  const levels: RiskLevel[] = passes.map((p) => (p.ok && p.output ? p.output.riskLevel : "MEDIUM")); // never assume "safe"
  const keyword = keywordRisk(latest);
  const risk = raiseOnly(maxRisk(levels), keyword.level);
  console.log(`[crisis] checks=${levels.join(",")} keywords=${keyword.level} => final ${risk}`);
  return { risk, levels, keyword, passes, runs };
}
