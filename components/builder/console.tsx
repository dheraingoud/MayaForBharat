"use client";
// Collapsible console under the preview: what the agent did, what its checks found and what the app logged.
import { ChevronUp, Wrench } from "lucide-react";
import { useState } from "react";
import { useLanguage } from "../maya/language";

export type ConsoleLine = { kind: "agent" | "check" | "app" | "error"; text: string };

type Props = { lines: ConsoleLine[]; problems: number; busy: boolean; onFix: () => void };

const TONE = { agent: "text-muted", check: "text-accent", app: "text-ink", error: "text-red-500" };

export function Console({ lines, problems, busy, onFix }: Props) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  return (
    <div className="shrink-0 px-3 pb-1.5">
      <div className="flex h-8 items-center gap-3 text-xs">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-1.5 font-semibold text-muted transition hover:text-ink">
          <ChevronUp className={`size-3.5 transition ${open ? "rotate-180" : ""}`} />
          {t.builder.console}
          <span className="tabular-nums">{lines.length}</span>
        </button>
        {problems > 0 && !busy && (
          <>
            <span role="alert" className="text-red-500">{t.builder.problem}</span>
            <button type="button" onClick={onFix} className="ml-auto flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 font-semibold text-white">
              <Wrench className="size-3" />
              {t.builder.fix}
            </button>
          </>
        )}
      </div>
      {open && (
        <ol aria-label={t.builder.console} className="quiet-scroll max-h-44 overflow-auto rounded-2xl bg-canvas p-3 font-mono text-[11px] leading-5">
          {lines.map((line, index) => (
            <li key={`${index}-${line.text}`} className={`whitespace-pre-wrap break-words ${TONE[line.kind]}`}>
              <span className="mr-2 inline-block w-10 select-none opacity-60">{line.kind}</span>
              {line.text}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
