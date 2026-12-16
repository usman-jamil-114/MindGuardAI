// Records every AI call (which agent, which prompt version, tokens, time, success or failure) in the AgentRun table.

import "server-only";
import { prisma } from "@/lib/db";
import type { AgentName, AgentRunStatus } from "@/lib/db/generated/prisma/enums";
import type { Prisma } from "@/lib/db/generated/prisma/client";

export interface RunRecord {
  agent: AgentName;
  pass: number;
  promptVersionId: string | null;
  model: string | null;
  output: unknown;
  status: AgentRunStatus;
  error?: string;
  tokensIn: number;
  tokensOut: number;
  latencyMs: number;
}

export interface Usage {
  model: string;
  tokensIn: number;
  tokensOut: number;
  latencyMs: number;
}

export function runRecord(
  agent: AgentName,
  pass: number,
  promptVersionId: string | null,
  usage: Partial<Usage>,
  output: unknown,
  status: AgentRunStatus,
  error?: string,
): RunRecord {
  return { agent, pass, promptVersionId, model: usage.model ?? null, output, status, error, tokensIn: usage.tokensIn ?? 0, tokensOut: usage.tokensOut ?? 0, latencyMs: usage.latencyMs ?? 0 };
}

export function failedStatus(message: string): AgentRunStatus {
  return /timed? ?out|aborted/i.test(message) ? "TIMEOUT" : "FAILED";
}

export async function saveRuns(messageId: string, runs: RunRecord[]) {
  if (!runs.length) return;
  try {
    await prisma.agentRun.createMany({
      data: runs.map((r) => ({
        messageId,
        agent: r.agent,
        pass: r.pass,
        promptVersionId: r.promptVersionId,
        model: r.model,
        output: (r.output ?? undefined) as Prisma.InputJsonValue | undefined,
        status: r.status,
        error: r.error,
        tokensIn: r.tokensIn,
        tokensOut: r.tokensOut,
        latencyMs: r.latencyMs,
      })),
    });
  } catch (error) {
    console.error("[ai] could not save agent runs:", error instanceof Error ? error.message : error);
  }
}
