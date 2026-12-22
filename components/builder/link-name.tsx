"use client";
// The public address of an app, with a name the owner can change.
import { useMutation } from "convex/react";
import { useState, type FormEvent } from "react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useLanguage } from "../maya/language";

export function LinkName({ appId, slug, onError, onRenamed }: { appId: Id<"apps">; slug: string; onError: (message: string) => void; onRenamed?: (slug: string) => void }) {
  const { t } = useLanguage();
  const rename = useMutation(api.publish.rename);
  const [name, setName] = useState(slug);
  const [problem, setProblem] = useState("");

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setProblem("");
    try {
      const saved = await rename({ appId, slug: name });
      onRenamed?.(saved);
    } catch (error) {
      const reason = (error as { data?: string }).data;
      if (reason) setProblem(reason);
      else onError((error as Error).message);
    }
  };

  return (
    <form onSubmit={save} className="grid min-w-0 gap-1.5 text-left">
      <label className="flex min-w-0 items-center rounded-2xl bg-canvas py-1 pl-4 pr-1 text-sm focus-within:ring-2 focus-within:ring-accent/50">
        <span className="sr-only">{t.live.name}</span>
        <span className="shrink-0 text-muted">/p/</span>
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={40} spellCheck={false} autoCapitalize="none" className="min-w-0 flex-1 bg-transparent py-1.5 outline-none" />
        {name !== slug && <button type="submit" className="shrink-0 rounded-xl bg-accent px-3 py-1.5 text-xs font-semibold text-white">{t.live.save}</button>}
      </label>
      {problem && <p role="alert" className="px-2 text-xs text-accent">{problem}</p>}
    </form>
  );
}
