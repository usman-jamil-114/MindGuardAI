"use client";

// File 103 — components/chat/delete-conversation-dialog.tsx
// What it does: the confirmation window shown before a conversation is deleted. It uses the browser's own dialog, so
// focus stays inside it and Esc closes it.

import { LoaderCircle } from "lucide-react";
import { useTranslations } from "@/lib/messages";
import { useEffect, useRef } from "react";

/** Confirmation before a conversation is deleted. Native <dialog>: focus trap, Esc to close, aria-modal. */
export function DeleteConversationDialog({
  title,
  flagged,
  pending,
  onConfirm,
  onCancel,
}: {
  title: string | null;
  flagged: boolean;
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations("chat");
  const ref = useRef<HTMLDialogElement>(null);
  const open = title !== null;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="delete-convo-title"
      aria-describedby="delete-convo-body"
      // Esc fires "cancel"; block it while the request runs so the dialog cannot vanish mid-delete.
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) onCancel();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !pending) onCancel();
      }}
      className="m-auto w-[min(92vw,420px)] rounded-[var(--radius-panel)] border border-line bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/40"
    >
      {open && (
        <div className="p-6">
          <h2 id="delete-convo-title" className="text-h3 text-ink">
            {t("deleteTitle")}
          </h2>
          <p id="delete-convo-body" dir="auto" className="mt-2 text-body leading-relaxed text-ink-soft">
            {t("deleteBody", { title })}
          </p>
          {flagged && <p className="mt-3 rounded-[var(--radius-control)] bg-surface-2 px-3 py-2 text-secondary text-ink-soft">{t("deleteFlaggedNote")}</p>}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              autoFocus
              disabled={pending}
              onClick={onCancel}
              className="inline-flex h-11 items-center justify-center rounded-full border border-line-strong px-5 text-secondary font-semibold text-ink transition-colors hover:bg-surface-2 disabled:opacity-50"
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              disabled={pending}
              aria-busy={pending}
              onClick={onConfirm}
              className="inline-flex h-11 items-center justify-center rounded-full bg-signal px-5 text-secondary font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {pending && <LoaderCircle size={16} aria-hidden className="me-2 animate-spin" />}
              {pending ? t("deleting") : t("deleteConversation")}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
