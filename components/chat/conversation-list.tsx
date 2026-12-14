"use client";

// File 72 — components/chat/conversation-list.tsx
// What it does: the "Recents" list in the student sidebar: past conversations, All / Flagged tabs, a menu to delete a
// conversation (with confirmation and a message). It can be folded and has no scrollbar of its own.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "@/lib/messages";
import { useEffect, useState, useTransition } from "react";
import { ChevronDown, MoreHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteConversation } from "@/lib/chat/actions";
import { cn } from "@/lib/utils";
import { DeleteConversationDialog } from "./delete-conversation-dialog";

interface ConversationListItem {
  id: string;
  title: string;
  flagged: boolean;
  lastMessageAt: string;
}

function when(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  return sameDay
    ? d.toLocaleTimeString("en-PK", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" })
    : d.toLocaleDateString("en-PK", { day: "numeric", month: "short", timeZone: "Asia/Karachi" });
}

/** the "Recents" section of the sidebar: past conversations, flagged filter. It can be folded; it has no scrollbar of its own. */
export function ConversationList({ items }: { items: ConversationListItem[] }) {
  const t = useTranslations("chat");
  const path = usePathname();
  const router = useRouter();
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (localStorage.getItem("mg_recents_open") === "0") setOpen(false);
  }, []);
  function toggle() {
    setOpen((v) => {
      localStorage.setItem("mg_recents_open", v ? "0" : "1");
      return !v;
    });
  }
  // Ids hidden immediately on delete; the server list catches up after revalidation.
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [menuId, setMenuId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConversationListItem | null>(null);
  const [pending, start] = useTransition();
  const visible = items.filter((i) => !hidden.has(i.id));
  const shown = flaggedOnly ? visible.filter((i) => i.flagged) : visible;

  useEffect(() => {
    if (!menuId) return;
    const close = () => setMenuId(null);
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", key);
    };
  }, [menuId]);

  function remove() {
    if (!confirm) return;
    const target = confirm;
    start(async () => {
      let r: { ok: boolean; error?: string };
      try {
        r = await deleteConversation(target.id);
      } catch {
        r = { ok: false };
      }
      if (!r.ok) {
        toast.error(t("deleteFailed"));
        return;
      }
      setHidden((h) => new Set(h).add(target.id));
      setConfirm(null);
      toast.success(t("deleted"));
      if (path === `/chat/${target.id}`) router.replace("/chat");
      router.refresh();
    });
  }

  return (
    <section className="mt-5" aria-label={t("recents")}>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls="recents-list"
        className="group flex w-full items-center gap-1.5 rounded-[var(--radius-control)] px-3 py-2 text-caption font-semibold text-ink-faint transition-colors hover:text-ink-soft"
      >
        {t("recents")}
        <ChevronDown size={14} aria-hidden className={cn("transition-transform duration-200", !open && "-rotate-90")} />
      </button>
      {open && (
        <div id="recents-list">
          <div className="mx-3 mb-1 mt-0.5 flex gap-4 text-caption font-semibold" role="tablist">
            {[false, true].map((f) => (
              <button
                key={String(f)}
                role="tab"
                aria-selected={flaggedOnly === f}
                onClick={() => setFlaggedOnly(f)}
                className={cn(
                  "border-b-2 pb-1 text-[12px] leading-none transition-colors",
                  flaggedOnly === f ? "border-marigold text-ink" : "border-transparent text-ink-faint hover:text-ink-soft",
                )}
              >
                {f ? t("flaggedOnly") : t("allConversations")}
              </button>
            ))}
          </div>
          <ul className="space-y-0.5">
        {shown.map((c) => {
          const active = path === `/chat/${c.id}`;
          return (
            <li key={c.id} className="group relative">
              <Link
                href={`/chat/${c.id}`}
                aria-current={active ? "page" : undefined}
                className={cn("block rounded-[var(--radius-control)] py-3 ps-3.5 pe-11 transition-colors", active ? "bg-surface-2" : "hover:bg-surface-2/60")}
              >
                <span className="flex items-center gap-2">
                  {c.flagged && <span className="h-2 w-2 shrink-0 rounded-full bg-signal" aria-label="Flagged" />}
                  <span className={cn("min-w-0 flex-1 truncate text-secondary", active ? "font-semibold text-ink" : "font-medium text-ink-soft")}>{c.title}</span>
                  <span className="shrink-0 text-caption tabular-nums text-ink-faint">{when(c.lastMessageAt)}</span>
                </span>
              </Link>
              <button
                type="button"
                aria-label={t("conversationActions")}
                aria-haspopup="menu"
                aria-expanded={menuId === c.id}
                onPointerDown={(e) => e.nativeEvent.stopImmediatePropagation()}
                onClick={() => setMenuId(menuId === c.id ? null : c.id)}
                className={cn(
                  "absolute end-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-ink-soft transition-opacity hover:bg-surface-2 hover:text-ink",
                  // always visible on touch; on desktop revealed on hover / focus / open
                  "lg:opacity-0 lg:focus-visible:opacity-100 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100",
                  menuId === c.id && "bg-surface-2 lg:opacity-100",
                )}
              >
                <MoreHorizontal size={16} aria-hidden />
              </button>
              {menuId === c.id && (
                <div
                  role="menu"
                  onPointerDown={(e) => e.nativeEvent.stopImmediatePropagation()}
                  className="absolute end-2 top-[calc(50%+22px)] z-20 min-w-44 rounded-[var(--radius-control)] border border-line bg-paper p-1 shadow-lg"
                >
                  <button
                    type="button"
                    role="menuitem"
                    autoFocus
                    onClick={() => {
                      setMenuId(null);
                      setConfirm(c);
                    }}
                    className="flex h-11 w-full items-center gap-2 rounded-[var(--radius-control)] px-3 text-secondary font-semibold text-signal hover:bg-signal-soft"
                  >
                    <Trash2 size={15} aria-hidden />
                    {t("deleteConversation")}
                  </button>
                </div>
              )}
            </li>
          );
        })}
            {shown.length === 0 && <li className="px-3 py-6 text-center text-secondary text-ink-soft">{flaggedOnly ? t("emptyFlagged") : t("empty")}</li>}
          </ul>
        </div>
      )}
      <DeleteConversationDialog title={confirm?.title ?? null} flagged={confirm?.flagged ?? false} pending={pending} onConfirm={remove} onCancel={() => setConfirm(null)} />
    </section>
  );
}
