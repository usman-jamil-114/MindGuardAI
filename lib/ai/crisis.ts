// The crisis agent: asks the AI how risky the latest message is, adds the keyword check and returns the final level.

import "server-only";
import { askForJson } from "./client";
import { contextBlock, type StudentContext } from "./context";
import { keywordRisk } from "./keywords";
import { promptFor } from "./prompts";
import { maxRisk, raiseOnly, RISK_LEVELS, type RiskLevel } from "./risk";
import { failedStatus, runRecord, type RunRecord } from "./runs";

const JSON_SHAPE = `Return ONLY a JSON object, with no other text, in exactly this shape:
{"riskLevel": "NONE" | "LOW" | "MEDIUM" | "HIGH", "directSigns": [string], "indirectSigns": [string], "reason": "one or two sentences for the counselor"}`;

const TEMPERATURES = [0.2, 0.5, 0.8];

export interface CrisisOutput {
  riskLevel: RiskLevel;
  directSigns: string[];
  indirectSigns: string[];
  reason: string;
}

export interface CrisisPass {
  pass: number;
  ok: boolean;
  output?: CrisisOutput;
  error?: string;
}

function settings() {
  const passes = Math.round(Number(process.env.CRISIS_PASSES));
  const timeout = Number(process.env.CRISIS_TIMEOUT_MS);
  return {
    passes: Number.isFinite(passes) && passes >= 1 ? Math.min(passes, 3) : 3,
    timeoutMs: Number.isFinite(timeout) && timeout > 0 ? timeout : 10_000,
  };
}

function checkAnswer(data: Record<string, unknown>): CrisisOutput {
  if (!RISK_LEVELS.includes(data.riskLevel as RiskLevel)) throw new Error("the model returned an unknown riskLevel");
  const list = (v: unknown) => (Array.isArray(v) ? v.map(String).filter(Boolean).slice(0, 8) : []);
  return {
    riskLevel: data.riskLevel as RiskLevel,
    directSigns: list(data.directSigns),
    indirectSigns: list(data.indirectSigns),
    reason: String(data.reason ?? ""),
  };
}

export async function assessRisk(latest: string, ctx: StudentContext) {
  const { passes: passCount, timeoutMs } = settings();
  const prompt = await promptFor("CRISIS");
  const system = `${prompt.system}\n\n${JSON_SHAPE}`;
  const user = `${contextBlock(ctx)}\n\n${ctx.knowledge}\n\nLatest student message:\n"""${latest}"""`;

  const results = await Promise.allSettled(TEMPERATURES.slice(0, passCount).map((t) => askForJson(system, user, t, timeoutMs, checkAnswer)));

  const passes: CrisisPass[] = [];
  const runs: RunRecord[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") {
      const { data, usage } = r.value;
      console.log(`[crisis] check ${i + 1}: ${data.riskLevel} - ${data.reason}`);
      passes.push({ pass: i + 1, ok: true, output: data });
      runs.push(runRecord("CRISIS", i + 1, prompt.id, usage, data, "SUCCESS"));
    } else {
      const msg = String(r.reason?.message ?? r.reason);
      console.error(`[crisis] check ${i + 1} FAILED, counted as MEDIUM:`, msg);
      passes.push({ pass: i + 1, ok: false, error: msg });
      runs.push(runRecord("CRISIS", i + 1, prompt.id, {}, null, failedStatus(msg), msg));
    }
  });

  const levels: RiskLevel[] = passes.map((p) => p.output?.riskLevel ?? "MEDIUM");
  const keyword = keywordRisk(latest);
  const risk = raiseOnly(maxRisk(levels), keyword.level);
  console.log(`[crisis] checks=${levels.join(",")} keywords=${keyword.level} => final ${risk}`);
  return { risk, levels, keyword, passes, runs };
}
