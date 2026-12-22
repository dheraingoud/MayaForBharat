"use client";
// The link that opens an app with full access to its saved data, with copy and reset.
import { useAction } from "convex/react";
import { KeyRound } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useLanguage } from "../maya/language";
import { CopyButton } from "./copy-button";

export function PrivateLink({ appId, slug, onError, onUrl }: { appId: Id<"apps">; slug: string; onError: (message: string) => void; onUrl?: (url: string) => void }) {
  const { t } = useLanguage();
  const privateKey = useAction(api.publish.privateKey);
  const [url, setUrl] = useState("");

  const load = (reset: boolean) =>
    privateKey({ appId, reset })
      .then((key) => {
        const next = `${location.origin}/p/${slug}?key=${key}`;
        setUrl(next);
        onUrl?.(next);
      })
      .catch((error: { data?: string; message: string }) => onError(error.data ?? error.message));

  useEffect(() => void load(false), [appId, slug]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="grid gap-3 rounded-3xl bg-accent/5 p-4 text-left">
      <div className="flex gap-3">
        <KeyRound className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.75} />
        <div>
          <h3 className="text-sm font-semibold">{t.access.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">{t.access.body}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <CopyButton text={url} label={t.access.copy} />
        {url && <a href={url} target="_blank" rel="noreferrer" className="rounded-full bg-surface px-4 py-2 text-xs font-semibold">{t.apps.open}</a>}
        <button type="button" onClick={() => confirm(t.access.confirmReset) && void load(true)} className="px-2 py-2 text-xs text-muted hover:text-accent">{t.access.reset}</button>
      </div>
    </section>
  );
}
