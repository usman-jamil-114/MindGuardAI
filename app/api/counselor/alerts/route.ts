// File 95 — app/api/counselor/alerts/route.ts
// What it does: the address the counselor's browser asks every few seconds for new case alerts (the live toast). Only an active counselor gets an answer.

import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

/** GET /api/counselor/alerts?after=<iso> — new case alerts for the signed-in counselor (live toast). */
export async function GET(req: Request) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) return Response.json({ alerts: [] }, { status: 401 });
  const me = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true, status: true } });
  if (me?.role !== "COUNSELOR" || me.status !== "ACTIVE") return Response.json({ alerts: [] }, { status: 403 });
  const after = new Date(new URL(req.url).searchParams.get("after") ?? Date.now());
  const alerts = await prisma.notification.findMany({
    where: { userId: session.user.id, type: "CASE_ALERT", createdAt: { gt: isNaN(+after) ? new Date() : after } },
    orderBy: { createdAt: "asc" },
    select: { id: true, title: true, body: true, link: true, createdAt: true },
  });
  return Response.json({ alerts, now: new Date().toISOString() });
}
