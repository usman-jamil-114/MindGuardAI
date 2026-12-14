"use server";

// File 97 — lib/admin/helpline-actions.ts
// What it does: the server actions of the helplines page: add, edit, show/hide, delete a helpline, and one click to add a counselor as a helpline. Every helpline number students see comes from here.

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "./require-admin";
import type { AdminState } from "./prompt-actions";

/** A helpline number: 3 to 15 digits, with an optional leading +. Spaces and dashes are removed. */
function cleanHelplinePhone(raw: string): string | null {
  const phone = raw.replace(/[^\d+]/g, "");
  return /^\+?\d{3,15}$/.test(phone) ? phone : null;
}

function revalidate() {
  revalidatePath("/admin/helplines");
  revalidatePath("/help");
}

/** Admin adds a new helpline. Every helpline number the students see comes from this table. */
export async function createHelpline(_prev: AdminState, fd: FormData): Promise<AdminState> {
  const me = await requireAdmin("content:manage");
  const title = String(fd.get("title") ?? "").trim().slice(0, 120);
  const body = String(fd.get("body") ?? "").trim().slice(0, 300);
  const phone = cleanHelplinePhone(String(fd.get("phone") ?? ""));
  const campusId = String(fd.get("campusId") ?? "") || null;
  if (!title) return { ok: false, error: "Write a name for the helpline." };
  if (!phone) return { ok: false, error: "Enter a valid phone number, for example 1122 or +923001234567." };
  if (campusId && !(await prisma.campus.findUnique({ where: { id: campusId }, select: { id: true } }))) return { ok: false, error: "Unknown campus." };
  const last = await prisma.knowledgeRecord.findFirst({ where: { type: "HELPLINE" }, orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
  const row = await prisma.knowledgeRecord.create({
    data: { type: "HELPLINE", title, body: body || "Call for support.", phone, campusId, sortOrder: (last?.sortOrder ?? 0) + 1 },
    select: { id: true },
  });
  await audit({ actorId: me.id, action: "KNOWLEDGE_CHANGED", targetType: "KnowledgeRecord", targetId: row.id, meta: { change: "helpline added", title } });
  revalidate();
  return { ok: true, saved: Date.now() };
}

/** Admin edits a helpline's name, number, description or campus. */
export async function updateHelpline(id: string, input: { title: string; phone: string; body: string; campusId: string }): Promise<{ ok: boolean; error?: string }> {
  const me = await requireAdmin("content:manage");
  const title = String(input?.title ?? "").trim().slice(0, 120);
  const body = String(input?.body ?? "").trim().slice(0, 300);
  const phone = cleanHelplinePhone(String(input?.phone ?? ""));
  const campusId = String(input?.campusId ?? "") || null;
  if (!title) return { ok: false, error: "Write a name for the helpline." };
  if (!phone) return { ok: false, error: "Enter a valid phone number, for example 1122 or +923001234567." };
  if (campusId && !(await prisma.campus.findUnique({ where: { id: campusId }, select: { id: true } }))) return { ok: false, error: "Unknown campus." };
  const r = await prisma.knowledgeRecord.updateMany({ where: { id, type: "HELPLINE" }, data: { title, phone, body: body || "Call for support.", campusId } });
  if (!r.count) return { ok: false, error: "This helpline no longer exists." };
  await audit({ actorId: me.id, action: "KNOWLEDGE_CHANGED", targetType: "KnowledgeRecord", targetId: id, meta: { change: "helpline edited", title } });
  revalidate();
  return { ok: true };
}

/** Make a helpline active (shown to students) or inactive. */
export async function setHelplineActive(id: string, active: boolean) {
  const me = await requireAdmin("content:manage");
  const r = await prisma.knowledgeRecord.updateMany({ where: { id, type: "HELPLINE" }, data: { active } });
  if (!r.count) return;
  await audit({ actorId: me.id, action: "KNOWLEDGE_CHANGED", targetType: "KnowledgeRecord", targetId: id, meta: { change: active ? "helpline shown" : "helpline hidden" } });
  revalidate();
}

/** Remove a helpline for good. */
export async function deleteHelpline(id: string) {
  const me = await requireAdmin("content:manage");
  const row = await prisma.knowledgeRecord.findFirst({ where: { id, type: "HELPLINE" }, select: { title: true } });
  if (!row) return;
  await prisma.knowledgeRecord.delete({ where: { id } });
  await audit({ actorId: me.id, action: "KNOWLEDGE_CHANGED", targetType: "KnowledgeRecord", targetId: id, meta: { change: "helpline removed", title: row.title } });
  revalidate();
}

/**
 * One click: an active counselor becomes a helpline for their own campus, using their name, phone and email.
 * The record id comes from the counselor id, so clicking twice never creates a second one, and a hidden one is shown again.
 */
export async function addCounselorAsHelpline(counselorId: string) {
  const me = await requireAdmin("content:manage");
  const c = await prisma.user.findFirst({
    where: { id: counselorId, role: "COUNSELOR", status: "ACTIVE" },
    select: { id: true, name: true, email: true, campusId: true, counselorProfile: { select: { phone: true } } },
  });
  const phone = c?.counselorProfile?.phone ? cleanHelplinePhone(c.counselorProfile.phone) : null;
  if (!c || !phone) return;
  const id = `counselor-helpline-${c.id}`;
  const data = { title: `${c.name} (campus counselor)`, body: `Campus counselor. Email: ${c.email}`, phone, campusId: c.campusId, active: true };
  await prisma.knowledgeRecord.upsert({ where: { id }, update: data, create: { id, type: "HELPLINE", sortOrder: 50, ...data } });
  await audit({ actorId: me.id, action: "KNOWLEDGE_CHANGED", targetType: "KnowledgeRecord", targetId: id, meta: { change: "counselor added as helpline", counselor: c.name } });
  revalidate();
}
