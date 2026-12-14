"use client";

// File 127 — components/admin/helpline-row.tsx
// What it does: one helpline in the admin list: Active/Inactive badge, Edit (opens a form in place), Activate/Deactivate
// and Delete (asks to confirm).

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { deleteHelpline, setHelplineActive, updateHelpline } from "@/lib/admin/helpline-actions";

export interface HelplineItem {
  id: string;
  title: string;
  phone: string;
  body: string;
  campusId: string | null;
  campusName: string | null;
  active: boolean;
}

/** One helpline in the admin list: Active/Inactive badge, Edit, Activate/Deactivate, Delete. Edit opens a form in place. */
export function HelplineRow({ item, campuses }: { item: HelplineItem; campuses: Array<{ id: string; name: string }> }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [value, setValue] = useState({ title: item.title, phone: item.phone ?? "", body: item.body, campusId: item.campusId ?? "" });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await updateHelpline(item.id, value).catch(() => ({ ok: false, error: "Could not save. Try again." }));
      if (res.ok) {
        toast.success("Saved");
        setEditing(false);
      } else setError(res.error ?? "Could not save.");
    });
  }

  return (
    <li className="px-5 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-ink">{item.title}</p>
          <p className="text-secondary tabular-nums text-ink-soft">
            {item.phone} · {item.campusName ?? "All campuses"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {item.active ? (
            <Badge tone="ok" dot>
              Active
            </Badge>
          ) : (
            <Badge>Inactive</Badge>
          )}
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => setEditing((v) => !v)}>
            {editing ? "Close" : "Edit"}
          </Button>
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => start(() => setHelplineActive(item.id, !item.active))}>
            {item.active ? "Deactivate" : "Activate"}
          </Button>
          {confirming ? (
            <>
              <Button size="sm" disabled={pending} onClick={() => start(() => deleteHelpline(item.id))}>
                Confirm delete
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setConfirming(false)}>
                Cancel
              </Button>
            </>
          ) : (
            <Button size="sm" variant="secondary" disabled={pending} onClick={() => setConfirming(true)}>
              Delete
            </Button>
          )}
        </div>
      </div>

      {editing && (
        <form onSubmit={save} className="mt-4 grid gap-3 rounded-[var(--radius-control)] border border-line bg-surface-2/50 p-4 sm:grid-cols-2">
          <label className="text-secondary font-semibold text-ink-soft">
            Name
            <Input className="mt-1 font-normal" value={value.title} onChange={(e) => setValue((v) => ({ ...v, title: e.target.value }))} maxLength={120} required />
          </label>
          <label className="text-secondary font-semibold text-ink-soft">
            Phone number
            <Input className="mt-1 font-normal" type="tel" value={value.phone} onChange={(e) => setValue((v) => ({ ...v, phone: e.target.value }))} required />
          </label>
          <label className="text-secondary font-semibold text-ink-soft sm:col-span-2">
            Short description
            <Input className="mt-1 font-normal" value={value.body} onChange={(e) => setValue((v) => ({ ...v, body: e.target.value }))} maxLength={300} />
          </label>
          <label className="text-secondary font-semibold text-ink-soft sm:col-span-2">
            Shown to
            <Select className="mt-1 font-normal" value={value.campusId} onChange={(e) => setValue((v) => ({ ...v, campusId: e.target.value }))}>
              <option value="">All campuses</option>
              {campuses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </label>
          {error && (
            <p role="alert" className="text-secondary text-signal sm:col-span-2">
              {error}
            </p>
          )}
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" disabled={pending}>
              Save changes
            </Button>
            <Button type="button" variant="secondary" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </li>
  );
}
