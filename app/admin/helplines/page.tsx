// File 123 — app/admin/helplines/page.tsx
// What it does: the helplines page (/admin/helplines): add, edit, hide and delete the numbers students see on the Help
// page, or add an active counselor as a helpline with one click.

import { prisma } from "@/lib/db";
import { ActionForm } from "@/components/admin/action-form";
import { HelplineRow } from "@/components/admin/helpline-row";
import { Badge } from "@/components/ui/badge";
import { SubmitButton } from "@/components/ui/submit-button";
import { Field, Input, Select } from "@/components/ui/field";
import { PageHeader, Panel } from "@/components/ui/page-header";
import { addCounselorAsHelpline, createHelpline } from "@/lib/admin/helpline-actions";
import { requireRole } from "@/lib/auth/session";

export const metadata = { title: "Helplines" };
export const dynamic = "force-dynamic";

/** The numbers students see on the Help page. The admin adds a new one, or turns an active counselor into one with a click. */
export default async function HelplinesPage() {
  await requireRole(["ADMIN"]);
  const [helplines, campuses, counselors] = await Promise.all([
    prisma.knowledgeRecord.findMany({ where: { type: "HELPLINE" }, orderBy: [{ sortOrder: "asc" }, { title: "asc" }], include: { campus: { select: { name: true } } } }),
    prisma.campus.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.user.findMany({
      where: { role: "COUNSELOR", status: "ACTIVE" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true, campus: { select: { name: true } }, counselorProfile: { select: { phone: true } } },
    }),
  ]);
  const added = new Set(helplines.filter((h) => h.active).map((h) => h.id));

  return (
    <div className="max-w-5xl">
      <PageHeader title="Helplines" description="The phone numbers students see on the Help page and next to a risk warning. Add a new number, or add an active counselor as a helpline with one click." />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Panel flush>
            <h2 className="border-b border-line px-5 py-3.5 font-bold text-ink">Current helplines</h2>
            <ul className="divide-y divide-line">
              {helplines.map((h) => (
                <HelplineRow key={h.id} item={{ id: h.id, title: h.title, phone: h.phone ?? "", body: h.body, campusId: h.campusId, campusName: h.campus?.name ?? null, active: h.active }} campuses={campuses} />
              ))}
              {helplines.length === 0 && <li className="px-5 py-6 text-secondary text-ink-soft">No helplines yet. Add one on the right.</li>}
            </ul>
          </Panel>

          <Panel flush>
            <h2 className="border-b border-line px-5 py-3.5 font-bold text-ink">Add an active counselor as a helpline</h2>
            <ul className="divide-y divide-line">
              {counselors.map((c) => {
                const phone = c.counselorProfile?.phone;
                const isAdded = added.has(`counselor-helpline-${c.id}`);
                return (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{c.name}</p>
                      <p className="text-caption text-ink-soft">
                        {c.email} · {c.campus?.name ?? "No campus"}
                      </p>
                      <p className="text-secondary tabular-nums text-ink-soft">{phone ?? <span className="text-ink-faint">No phone number yet</span>}</p>
                    </div>
                    {isAdded ? (
                      <Badge tone="ok" dot>
                        Added
                      </Badge>
                    ) : (
                      <form action={addCounselorAsHelpline.bind(null, c.id)}>
                        <SubmitButton size="sm" disabled={!phone} title={!phone ? "The counselor needs a phone number first" : undefined}>
                          Add as helpline
                        </SubmitButton>
                      </form>
                    )}
                  </li>
                );
              })}
              {counselors.length === 0 && <li className="px-5 py-6 text-secondary text-ink-soft">No approved counselors yet.</li>}
            </ul>
          </Panel>
        </div>

        <Panel>
          <h2 className="mb-1 font-bold text-ink">Add a helpline</h2>
          <p className="mb-4 text-secondary text-ink-soft">For any number, such as an emergency service or a counseling office.</p>
          <ActionForm action={createHelpline} submit="Add helpline" reset>
            <Field label="Name" htmlFor="title">
              <Input id="title" name="title" placeholder="Campus counseling office" required maxLength={120} />
            </Field>
            <Field label="Phone number" htmlFor="phone">
              <Input id="phone" name="phone" type="tel" placeholder="1122 or +923001234567" required />
            </Field>
            <Field label="Short description" htmlFor="body">
              <Input id="body" name="body" placeholder="Open 9 am to 5 pm" maxLength={300} />
            </Field>
            <Field label="Shown to" htmlFor="campusId">
              <Select id="campusId" name="campusId" defaultValue="">
                <option value="">All campuses</option>
                {campuses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
          </ActionForm>
        </Panel>
      </div>
    </div>
  );
}
