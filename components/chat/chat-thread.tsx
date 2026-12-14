"use client";

// File 73 — components/chat/chat-thread.tsx
// What it does: the message screen: bubbles, typing dots, input box and the call to sendMessage.

import { useRouter } from "next/navigation";
import { useTranslations } from "@/lib/messages";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, LoaderCircle } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { sendMessage } from "@/lib/chat/actions";
import type { CaseCounselor, CaseState } from "@/lib/chat/queries";
import { cn } from "@/lib/utils";
import { CrisisBanner } from "./crisis-banner";

export interface ChatMessage {
  id: string;
  sender: "STUDENT" | "ASSISTANT" | "SYSTEM" | "COUNSELOR";
  text: string;
  at: string;
  risk: string | null;
  mood?: { predominantEmotion: string; wellnessScore: number; severity: string } | null;
}

interface Props {
  /** "new" for a blank conversation, otherwise the conversation id. */
  conversationId: string;
  title: string;
  initialMessages: ChatMessage[];
  /** The student the screen belongs to (names the cookie that remembers a closed banner). */
  userId: string;
  /** When the latest medium/high risk message was sent (ms), if within the last 7 days. */
  initialLastRiskAt: number | null;
  /** When the student closed the banner (ms), from the cookie. */
  initialDismissedAt: number | null;
  /** This conversation holds a medium or high risk message (the red dot by its title). */
  initialFlagged: boolean;
  initialCaseState: CaseState;
  initialCounselor: CaseCounselor | null;
  /** False when a required consent was withdrawn: the chat is paused. */
  consentOk: boolean;
  initialQuery?: string;
  /** SHOW_DEBUG=1 on the server: show risk and mood labels under the student's messages (testing only). */
  debug?: boolean;
}

type UiMessage = ChatMessage & { key: string };

export function ChatThread(props: Props) {
  const t = useTranslations("chat");
  const tc = useTranslations("common");
  const router = useRouter();
  const [messages, setMessages] = useState<UiMessage[]>(() => props.initialMessages.map((m) => ({ ...m, key: m.id })));
  const seq = useRef(0);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(props.consentOk ? null : t("consentPaused"));
  const [lastRiskAt, setLastRiskAt] = useState<number | null>(props.initialLastRiskAt);
  const [dismissedAt, setDismissedAt] = useState<number | null>(props.initialDismissedAt);
  const [convoFlagged, setConvoFlagged] = useState(props.initialFlagged);
  const [caseState, setCaseState] = useState<CaseState>(props.initialCaseState);
  const [counselor, setCounselor] = useState<CaseCounselor | null>(props.initialCounselor);
  // The server refreshes after every message and when a chat opens; follow what it says about the case.
  useEffect(() => {
    setCaseState(props.initialCaseState);
    setCounselor(props.initialCounselor);
  }, [props.initialCaseState, props.initialCounselor]);
  // The banner shows while there is a recent medium/high risk message or an active case, until the student closes it.
  // A new medium/high message after that brings it back.
  const bannerVisible = (lastRiskAt !== null || caseState !== "NONE") && !(dismissedAt !== null && dismissedAt >= (lastRiskAt ?? 0));
  const closeBanner = useCallback(() => {
    const now = Date.now();
    setDismissedAt(now);
    document.cookie = `mg_cd_${props.userId}=${now}; path=/; max-age=${7 * 86400}; samesite=lax`;
  }, [props.userId]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true); // follow new messages only while the reader is at the bottom
  const lastCount = useRef(props.initialMessages.length);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sentInitial = useRef(false);

  // Put the cursor in the message box as soon as a chat opens (New chat, or opening a past chat).
  useEffect(() => {
    inputRef.current?.focus();
  }, [props.conversationId]);

  // The server sent the saved messages (after a send, the page refreshes): they replace the temporary ones.
  useEffect(() => {
    if (props.initialMessages.length === 0) return;
    setMessages(props.initialMessages.map((m) => ({ ...m, key: m.id })));
    setSending(false);
    inputRef.current?.focus();
  }, [props.initialMessages]);

  // Keep the newest message in view. A new message (yours, the "thinking" dots) glides down. If you scroll up to
  // read, it leaves you alone until you send again.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !stickToBottom.current) return;
    const added = messages.length !== lastCount.current;
    lastCount.current = messages.length;
    const id = requestAnimationFrame(() => el.scrollTo({ top: el.scrollHeight, behavior: added ? "smooth" : "auto" }));
    return () => cancelAnimationFrame(id);
  }, [messages, sending]);

  // First paint of an existing conversation: start at the bottom.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [props.conversationId]);

  const send = useCallback(
    async (text: string) => {
      const value = text.trim();
      if (!value || sending || !props.consentOk) return;
      setError(null);
      stickToBottom.current = true; // sending always brings you back to the bottom
      setSending(true);
      const now = new Date().toISOString();
      const n = ++seq.current;
      // Your message and the "thinking" dots appear at once, before the server has answered.
      setMessages((all) => [
        ...all,
        { id: "pending-student", key: `local-s-${n}`, sender: "STUDENT", text: value, at: now, risk: null },
        { id: "pending-reply", key: `local-r-${n}`, sender: "ASSISTANT", text: "", at: now, risk: null },
      ]);
      try {
        const res = await sendMessage({ conversationId: props.conversationId === "new" ? null : props.conversationId, text: value });
        if (!res.ok) {
          setMessages((all) => all.filter((m) => m.id !== "pending-student" && m.id !== "pending-reply"));
          setDraft(value);
          setError(res.error ?? t("errorGeneric"));
          setSending(false);
          return;
        }
        if (res.banner) setLastRiskAt(Date.now());
        if (res.risk === "MEDIUM" || res.risk === "HIGH") setConvoFlagged(true);
        if (res.caseState) setCaseState(res.caseState);
        // A new chat moves to its own address; an open chat reloads its messages. Either way the saved
        // messages arrive as props and replace the temporary ones (see the effect above).
        if (props.conversationId === "new") router.replace(`/chat/${res.conversationId}`);
        else router.refresh();
        router.refresh(); // the Recents list lives in the layout: refresh it too
      } catch {
        setMessages((all) => all.filter((m) => m.id !== "pending-student" && m.id !== "pending-reply"));
        setDraft(value);
        setError(t("errorGeneric"));
        setSending(false);
      }
    },
    [props.conversationId, props.consentOk, router, sending, t],
  );

  // A starter from the chat home ("I can't sleep") is sent as the first message.
  useEffect(() => {
    if (props.initialQuery && !sentInitial.current && props.initialMessages.length === 0) {
      sentInitial.current = true;
      void send(props.initialQuery);
    }
  }, [props.initialQuery, props.initialMessages.length, send]);

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const v = draft;
    setDraft("");
    if (inputRef.current) inputRef.current.style.height = "";
    void send(v);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-line bg-paper px-5">
        <h1 className="min-w-0 flex-1 truncate whitespace-nowrap! text-h3 text-ink">{props.title}</h1>
        {convoFlagged && <span className="h-2 w-2 shrink-0 rounded-full bg-signal" aria-label="Flagged" />}
      </header>

      {bannerVisible && <CrisisBanner caseState={caseState} counselor={counselor} onClose={closeBanner} />}

      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
        }}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-8"
      >
        <div className="mx-auto flex max-w-5xl flex-col gap-5">
          {messages.length === 0 && !sending && (
            <div className="flex flex-col items-center py-16 text-center">
              <span className="relative grid place-items-center">
                <span className="relative grid h-16 w-16 place-items-center rounded-[22px] bg-marigold-soft ring-8 ring-marigold-soft/50">
                  <LogoMark size={34} animate bare />
                </span>
              </span>
              <p className="mt-5 max-w-[40ch] text-body leading-relaxed text-ink-soft">{t("noMessages")}</p>
            </div>
          )}
          {messages.map((m) =>
            m.sender === "STUDENT" ? (
              <div key={m.key} className="mg-pop flex flex-col items-end">
                <p dir="auto" className="max-w-[min(85%,720px)] whitespace-pre-wrap rounded-[var(--radius-panel)] rounded-ee-sm bg-brand px-4.5 py-3 text-body leading-relaxed text-brand-ink">
                  {m.text}
                </p>
                {props.debug && (m.risk || m.mood) && (
                  <span className="mt-1 text-caption text-ink-faint">
                    {m.risk ? `[risk: ${m.risk}] ` : ""}
                    {m.mood ? `[mood: ${m.mood.predominantEmotion}, ${m.mood.wellnessScore}/10, ${m.mood.severity}]` : ""}
                  </span>
                )}
              </div>
            ) : (
              <div key={m.key} className="mg-pop flex gap-3">
                <span className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface ring-1 ring-marigold/50">
                  <LogoMark size={22} bare animate={m.id === "pending-reply" && sending} />
                </span>
                <div className="min-w-0 flex-1">
                  {m.text ? (
                    <p dir="auto" className="max-w-[min(100%,800px)] whitespace-pre-wrap rounded-[var(--radius-panel)] rounded-ss-sm bg-surface px-4.5 py-3 text-body leading-relaxed text-ink">
                      {m.text}
                    </p>
                  ) : (
                    <p className="inline-flex items-center gap-2 rounded-[var(--radius-panel)] rounded-ss-sm bg-surface px-4 py-3.5" role="status">
                      <span className="mg-typing flex gap-1" aria-hidden>
                        <span className="h-1.5 w-1.5 rounded-full bg-marigold" />
                        <span className="h-1.5 w-1.5 rounded-full bg-marigold" />
                        <span className="h-1.5 w-1.5 rounded-full bg-marigold" />
                      </span>
                      <span className="sr-only">{t("thinking")}…</span>
                    </p>
                  )}
                </div>
              </div>
            ),
          )}
        </div>
      </div>

      <div className="sticky bottom-0 shrink-0 bg-paper px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2">
        {error && (
          <p role="alert" className="mx-auto mb-2 max-w-5xl rounded-[var(--radius-control)] border border-signal/20 bg-signal-soft px-3.5 py-2.5 text-secondary text-signal">
            {error}
          </p>
        )}
        <form onSubmit={submit} className="mx-auto flex max-w-5xl items-end gap-2 rounded-[var(--radius-panel)] border border-line-strong bg-surface p-2 ps-3 transition-[border-color,box-shadow] focus-within:border-marigold focus-within:ring-1 focus-within:ring-marigold">
          <textarea
            ref={inputRef}
            dir="auto"
            rows={1}
            value={draft}
            disabled={!props.consentOk}
            maxLength={2000}
            onChange={(e) => {
              setDraft(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={t("placeholderLive")}
            aria-label={t("placeholderLive")}
            className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-body text-ink placeholder:text-ink-faint focus:outline-none focus-visible:outline-none!"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim() || !props.consentOk}
            aria-label={t("send")}
            className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full bg-marigold text-ink-soft transition-[opacity,transform] active:scale-95 disabled:opacity-30")}
          >
            {sending ? <LoaderCircle size={18} aria-hidden className="animate-spin" /> : <ArrowUp size={18} aria-hidden />}
          </button>
        </form>
        <p className="mx-auto mt-2 max-w-5xl text-center text-caption text-ink-faint">{tc("aiNotice")}</p>
      </div>
    </div>
  );
}
