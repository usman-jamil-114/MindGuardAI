// The server actions of the helplines page: add, edit, show/hide, delete a helpline, and one click to add a counselor as a helpline.

"use server";


import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "./require-admin";
import type { AdminState } from "./prompt-actions";

function cleanHelplinePhone(raw: string): string | null {
  const phone = raw.replace(/[^\d+]/g, "");
  return /^\+?\d{3,15}$/.test(phone) ? phone : null;
}

function revalidate() {
  revalidatePath("/admin/helplines");
  revalidatePath("/help");
}

export async function createHelpline(_prev: AdminState, fd: FormData): Promise<AdminState> {
  const me = await requireAdmin("content:manage");
  const title = String(fd.get("title") ?? "").trim().slice(0, 120);
  const body = String(fd.get("body") ?? "").trim().slice(0, 300);
  const phone = cleanHelplinePhone(String(fd.get("phone") ?? ""));
  const campusId = String(fd.get("campusId") ?? "") || null;
  if (!title) return { ok: false, error: "Write a name for the helpline." };
  if (!phone) return { ok: false, error: "Enter a valid phone number, for example +923001234567." };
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

export async function updateHelpline(id: string, input: { title: string; phone: string; body: string; campusId: string }): Promise<{ ok: boolean; error?: string }> {
  const me = await requireAdmin("content:manage");
  const title = String(input?.title ?? "").trim().slice(0, 120);
  const body = String(input?.body ?? "").trim().slice(0, 300);
  const phone = cleanHelplinePhone(String(input?.phone ?? ""));
  const campusId = String(input?.campusId ?? "") || null;
  if (!title) return { ok: false, error: "Write a name for the helpline." };
  if (!phone) return { ok: false, error: "Enter a valid phone number, for example +923001234567." };
  if (campusId && !(await prisma.campus.findUnique({ where: { id: campusId }, select: { id: true } }))) return { ok: false, error: "Unknown campus." };
  const r = await prisma.knowledgeRecord.updateMany({ where: { id, type: "HELPLINE" }, data: { title, phone, body: body || "Call for support.", campusId } });
  if (!r.count) return { ok: false, error: "This helpline no longer exists." };
  await audit({ actorId: me.id, action: "KNOWLEDGE_CHANGED", targetType: "KnowledgeRecord", targetId: id, meta: { change: "helpline edited", title } });
  revalidate();
  return { ok: true };
}

export async function setHelplineActive(id: string, active: boolean) {
  const me = await requireAdmin("content:manage");
  const r = await prisma.knowledgeRecord.updateMany({ where: { id, type: "HELPLINE" }, data: { active } });
  if (!r.count) return;
  await audit({ actorId: me.id, action: "KNOWLEDGE_CHANGED", targetType: "KnowledgeRecord", targetId: id, meta: { change: active ? "helpline shown" : "helpline hidden" } });
  revalidate();
}

export async function deleteHelpline(id: string) {
  const me = await requireAdmin("content:manage");
  const row = await prisma.knowledgeRecord.findFirst({ where: { id, type: "HELPLINE" }, select: { title: true } });
  if (!row) return;
  await prisma.knowledgeRecord.delete({ where: { id } });
  await audit({ actorId: me.id, action: "KNOWLEDGE_CHANGED", targetType: "KnowledgeRecord", targetId: id, meta: { change: "helpline removed", title: row.title } });
  revalidate();
}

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
