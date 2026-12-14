// File 125 — app/admin/prompts/page.tsx
// What it does: the prompts page (/admin/prompts): the versions of each agent's instructions. One version is active;
// saving makes a new inactive version; old ones are never changed.

import Link from "next/link";
import { prisma } from "@/lib/db";
import type { AgentName } from "@/lib/db/generated/prisma/enums";
import { ActionForm, Textarea } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";
import { SubmitButton } from "@/components/ui/submit-button";
import { Field, Input } from "@/components/ui/field";
import { PageHeader, Panel } from "@/components/ui/page-header";
import { activatePrompt, createPromptVersion } from "@/lib/admin/prompt-actions";
import { requireRole } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Prompt versions" };
export const dynamic = "force-dynamic";

const AGENTS: Array<[AgentName, string, string]> = [
  ["CRISIS", "Crisis", "Runs three times per message and decides the risk level."],
  ["MOOD", "Mood", "Reads emotions, sentiment and a 1–10 wellness score."],
  ["CONVERSATION", "Reply", "Writes the reply the student reads."],
];

/** Versioned prompts per agent; one active; older versions read-only. A fixed safety layer is always added in code. */
export default async function PromptsPage({ searchParams }: { searchParams: Promise<{ agent?: string }> }) {
  await requireRole(["ADMIN"]);
  const sp = await searchParams;
  const agent = (AGENTS.find(([a]) => a === sp.agent)?.[0] ?? "CRISIS") as AgentName;
  const [versions, runs] = await Promise.all([
    prisma.promptVersion.findMany({ where: { agent }, orderBy: { version: "desc" }, include: { createdBy: { select: { name: true } } } }),
    prisma.agentRun.groupBy({ by: ["promptVersionId"], where: { agent }, _count: true }),
  ]);
  const active = versions.find((v) => v.isActive);
  const used = (id: string) => runs.find((r) => r.promptVersionId === id)?._count ?? 0;

  return (
    <div className="max-w-5xl">
      <PageHeader title="Prompt versions" description="Each agent uses its active version. Saving makes a new inactive version; nothing is ever overwritten. Agents use the active version at once." />
      <div role="tablist" className="mb-4 flex flex-wrap gap-1 rounded-full border border-line bg-surface p-1">
        {AGENTS.map(([a, label]) => (
          <Link
            key={a}
            role="tab"
            aria-selected={a === agent}
            href={`/admin/prompts?agent=${a}`}
            className={cn("inline-flex h-8 items-center rounded-full px-3.5 transition-all duration-300 text-secondary font-semibold", a === agent ? "bg-brand text-brand-ink" : "text-ink-soft hover:text-ink")}
          >
            {label}
          </Link>
        ))}
      </div>
      <p className="mb-4 text-secondary text-ink-soft">{AGENTS.find(([a]) => a === agent)![2]}</p>

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <Panel>
          <h2 className="mb-1 font-bold text-ink">New version</h2>
          <p className="mb-4 text-secondary text-ink-soft">Starts from the active version. Activate it from the list once saved.</p>
          {/* key: a new form per agent, so the box starts from that agent's active prompt, not the previous tab's text */}
          <ActionForm key={`${agent}-${active?.id ?? "none"}`} action={createPromptVersion} submit="Save as new version">
            <input type="hidden" name="agent" value={agent} />
            <Textarea name="content" rows={14} className="font-mono text-secondary leading-relaxed" defaultValue={active?.content ?? ""} aria-label="Prompt" />
            <Field label="What changed" htmlFor="notes">
              <Input id="notes" name="notes" placeholder="Shorter replies in Roman Urdu" />
            </Field>
          </ActionForm>
        </Panel>
        <Panel flush>
          <h2 className="border-b border-line px-5 py-3.5 font-bold text-ink">Versions</h2>
          <ul className="divide-y divide-line">
            {versions.map((v) => (
              <li key={v.id} className="px-5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold tabular-nums text-ink">v{v.version}</p>
                  {v.isActive ? (
                    <Badge tone="ok" dot>
                      Active
                    </Badge>
                  ) : (
                    <form action={activatePrompt.bind(null, v.id)}>
                      <SubmitButton size="sm" variant="secondary">
                        Activate
                      </SubmitButton>
                    </form>
                  )}
                </div>
                <p className="mt-1 text-caption text-ink-soft">{v.notes ?? "No notes"}</p>
                <p className="mt-0.5 text-caption tabular-nums text-ink-faint">
                  {v.createdAt.toLocaleDateString("en-GB", { dateStyle: "medium" })} · {v.createdBy?.name ?? "seed"} · {used(v.id)} runs
                </p>
              </li>
            ))}
            {versions.length === 0 && <li className="px-5 py-6 text-secondary text-ink-soft">No versions yet; the built-in default is used.</li>}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
