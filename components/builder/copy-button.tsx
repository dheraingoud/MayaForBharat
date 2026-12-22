"use client";
// Copies a link and says so.
import { useState } from "react";
import { useLanguage } from "../maya/language";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button type="button" disabled={!text} onClick={() => void copy()} className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white transition hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50">
      {copied ? t.access.copied : label}
    </button>
  );
}
