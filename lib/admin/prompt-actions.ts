"use server";

// File 99 — lib/admin/prompt-actions.ts
// What it does: the server actions of the prompts page: save a new version of an agent's instructions (inactive), and activate a version (only one is active per agent).

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { clearPromptCache } from "@/lib/ai/prompts";
import { audit } from "@/lib/audit";
import { requireAdmin } from "./require-admin";

export type AdminState = { ok: boolean; error?: string; saved?: number };

/** A new prompt version is saved inactive; older versions stay read-only. */
export async function createPromptVersion(_prev: AdminState, fd: FormData): Promise<AdminState> {
  const me = await requireAdmin("content:manage");
  const agent = String(fd.get("agent") ?? "") as "CRISIS" | "MOOD" | "CONVERSATION";
  const content = String(fd.get("content") ?? "").trim();
  const notes = String(fd.get("notes") ?? "").trim().slice(0, 200) || null;
  if (!["CRISIS", "MOOD", "CONVERSATION"].includes(agent)) return { ok: false, error: "Unknown agent." };
  if (content.length < 40) return { ok: false, error: "The prompt is too short." };
  const last = await prisma.promptVersion.findFirst({ where: { agent }, orderBy: { version: "desc" }, select: { version: true, content: true } });
  if (last?.content === content) return { ok: false, error: "Nothing changed from the latest version." };
  await prisma.promptVersion.create({ data: { agent, content, notes, version: (last?.version ?? 0) + 1, createdById: me.id } });
  revalidatePath("/admin/prompts");
  return { ok: true, saved: Date.now() };
}

/** Exactly one active version per agent (partial unique index). Agents use it at once (the prompt cache is cleared). */
export async function activatePrompt(id: string) {
  const me = await requireAdmin("content:manage");
  const p = await prisma.promptVersion.findUnique({ where: { id }, select: { agent: true, version: true } });
  if (!p) return;
  await prisma.$transaction([
    prisma.promptVersion.updateMany({ where: { agent: p.agent, isActive: true }, data: { isActive: false } }),
    prisma.promptVersion.update({ where: { id }, data: { isActive: true } }),
  ]);
  clearPromptCache(); // agents use the new version at once
  await audit({ actorId: me.id, action: "PROMPT_ACTIVATED", targetType: "PromptVersion", targetId: id, meta: { agent: p.agent, version: p.version } });
  revalidatePath("/admin/prompts");
}
