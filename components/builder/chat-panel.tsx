"use client";
// Conversation with MAYA: messages, the plan card, live activity and the composer.
import { ArrowUp, Square, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { Brief } from "@/convex/pipeline/brief";
import { describeActivity } from "@/lib/activity";
import { useLanguage } from "../maya/language";
import { MicButton, type Transcribe } from "../maya/mic-button";
import { ThinkingOrb } from "./orb/ThinkingOrb";

const THEMES = ["saffron", "forest", "ocean", "rose", "midnight"] as const;

export type ChatProps = {
  messages: { _id: string; role: "owner" | "maya"; text: string }[];
  turn: { kind: string; status: string; events: { type: string; text: string }[] } | null;
  brief: Brief | null;
  selection: string;
  transcribe: Transcribe;
  onSend: (text: string) => void;
  onStop: () => void;
  onApprove: (brief: Brief) => void;
  onRetry: () => void;
  onClearSelection: () => void;
};

function PlanCard({ brief, onApprove }: { brief: Brief; onApprove: (brief: Brief) => void }) {
  const { t } = useLanguage();
  const [draft, setDraft] = useState(brief);

  return (
    <div className="grid shrink-0 gap-4 rounded-[1.75rem] bg-surface p-5 shadow-[0_18px_44px_-28px_rgb(0_0_0/0.35)]">
      <h2 className="font-display text-base font-semibold">{t.builder.planTitle}</h2>
      <label className="grid gap-1 text-xs font-medium text-muted">
        {t.builder.appName}
        <input value={draft.name} maxLength={60} onChange={(event) => setDraft({ ...draft, name: event.target.value })}
          className="rounded-full bg-canvas px-4 py-2.5 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent/50" />
      </label>
      <ul className="grid gap-1.5 text-sm">
        {draft.pages.map((page) => (
          <li key={page.name}>
            <span className="font-semibold">{page.name}</span> <span className="text-muted">{page.purpose}</span>
            {(page.features?.length ?? 0) > 0 && (
              <ul className="mt-1 grid list-disc gap-0.5 pl-5 text-xs text-muted">
                {page.features.map((feature) => <li key={feature}>{feature}</li>)}
              </ul>
            )}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted">{t.builder.theme}</span>
        {THEMES.map((theme) => (
          <button key={theme} type="button" aria-pressed={draft.theme === theme} onClick={() => setDraft({ ...draft, theme })}
            className={`rounded-full px-3.5 py-1.5 text-xs transition ${draft.theme === theme ? "bg-accent text-white" : "bg-canvas text-muted hover:text-ink"}`}>
            {theme}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => onApprove({ ...draft, name: draft.name.trim() || brief.name })}
        className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover active:scale-[0.98]">
        {t.builder.approve}
      </button>
    </div>
  );
}

export function ChatPanel({ messages, turn, brief, selection, transcribe, onSend, onStop, onApprove, onRetry, onClearSelection }: ChatProps) {
  const { t } = useLanguage();
  const [text, setText] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const running = turn?.status === "running";
  const background = turn?.kind === "fix" || turn?.kind === "review";
  const activity = running ? describeActivity(turn.events, t.builder).slice(-4) : [];
  const steps = turn && !running ? describeActivity(turn.events, t.builder) : [];
  const awaitingApproval = brief && turn?.kind === "plan" && turn.status === "done";

  useEffect(() => {
    log.current?.scrollTo?.({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, activity.length, turn?.status]);

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if ((running && !background) || !text.trim()) return;
    onSend(text.trim());
    setText("");
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={log} className="quiet-scroll relative flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 py-5" aria-live="polite">
        {messages.map((message) => (
          <p key={message._id}
            className={message.role === "owner"
              ? "ml-auto max-w-[88%] shrink-0 whitespace-pre-wrap rounded-3xl rounded-br-lg bg-surface px-4 py-2.5 text-sm leading-relaxed"
              : "shrink-0 whitespace-pre-wrap text-sm leading-7"}>
            <span className="sr-only">{message.role === "owner" ? t.builder.you : t.builder.maya}: </span>
            {message.text}
          </p>
        ))}
        {steps.length > 0 && (
          <details className="shrink-0 text-sm text-muted">
            <summary className="cursor-pointer select-none">{steps.length} {t.builder.steps}</summary>
            <ul className="mt-2 grid gap-1 pl-4 text-xs">
              {steps.map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}
            </ul>
          </details>
        )}
        {awaitingApproval && <PlanCard key={brief.summary} brief={brief} onApprove={onApprove} />}
        {running && (
          <div className="flex items-start gap-3">
            <ThinkingOrb size={64} state={turn.kind === "plan" ? "composing" : turn.kind === "edit" ? "solving" : "working"} />
            <div className="grid gap-1 pt-1 text-sm">
              <p className="font-medium">{turn.kind === "plan" ? t.builder.planning : turn.kind === "fix" ? t.builder.polishing : turn.kind === "review" ? t.builder.reviewing : turn.kind === "edit" ? t.builder.changing : t.builder.building}…</p>
              {activity.map((line, index) => <p key={`${index}-${line}`} className="text-xs text-muted">{line}</p>)}
            </div>
          </div>
        )}
        {(turn?.status === "failed" || (turn?.status === "stopped" && turn.kind !== "plan")) && (
          <button type="button" onClick={onRetry} className="w-fit shrink-0 rounded-full bg-surface px-5 py-2.5 text-sm font-medium transition hover:text-accent">
            {t.builder.retry}
          </button>
        )}
      </div>

      {selection && (
        <p className="mx-3 flex items-center justify-between gap-2 rounded-full bg-accent/10 px-3 py-2 text-xs">
          <span className="truncate">{t.builder.selected}: {selection}</span>
          <button type="button" onClick={onClearSelection} aria-label="Clear selection"><X className="size-3.5" /></button>
        </p>
      )}
      <form onSubmit={submit} className="m-3 mt-2 flex flex-col gap-1 rounded-[1.75rem] bg-surface p-2.5 shadow-[0_18px_44px_-28px_rgb(0_0_0/0.4)] transition focus-within:ring-2 focus-within:ring-accent/30">
        <textarea value={text} onChange={(event) => setText(event.target.value)} onKeyDown={onKeyDown} rows={1} maxLength={2000}
          placeholder={t.builder.compose} aria-label={t.builder.compose}
          className="field-sizing-content max-h-40 min-h-12 w-full resize-none bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-faint" />
        <div className="flex items-center justify-end gap-2">
        <MicButton size="sm" transcribe={transcribe} onText={(spoken) => setText((current) => `${current} ${spoken}`.trim())} />
        {running && (
          <button type="button" onClick={onStop} aria-label={t.builder.stop}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-canvas text-ink hover:text-accent">
            <Square className="size-3.5 fill-current" />
          </button>
        )}
        {(!running || background) && (
          <button type="submit" disabled={!text.trim()} aria-label={t.builder.send}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-white disabled:bg-canvas disabled:text-faint">
            <ArrowUp className="size-4" strokeWidth={2.5} />
          </button>
        )}
        </div>
      </form>
    </div>
  );
}
