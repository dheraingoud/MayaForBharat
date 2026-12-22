"use client";
// Publishes the app and offers its public link, QR code and private link.
import { useMutation } from "convex/react";
import { toDataURL } from "qrcode";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useLanguage } from "../maya/language";
import { CopyButton } from "./copy-button";
import { LinkName } from "./link-name";
import { PrivateLink } from "./private-link";

type Props = { appId: Id<"apps">; disabled: boolean; published: boolean; slug: string; visibility: "none" | "private" | "shared"; onPublished: () => void; onError: (message: string) => void };

export function PublishButton({ appId, disabled, published, slug, visibility, onPublished, onError }: Props) {
  const { t } = useLanguage();
  const publish = useMutation(api.publish.publish);
  const [share, setShare] = useState<{ url: string; qr: string } | null>(null);
  const [open, setOpen] = useState(false);

  const show = async (url: string) => setShare({ url, qr: await toDataURL(url, { margin: 1, width: 200 }) });

  const go = async () => {
    try {
      await publish({ appId });
      onPublished();
      if (visibility !== "private") await show(`${location.origin}/p/${slug}`);
      setOpen(true);
    } catch (error) {
      onError((error as { data?: string; message: string }).data ?? (error as Error).message);
    }
  };

  return (
    <div className="relative flex items-center gap-2">
      <button type="button" disabled={disabled} onClick={() => void go()}
        className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50">
        {published ? t.publish.again : t.builder.publish}
      </button>
      {open && (
        <div role="dialog" aria-label={t.publish.live} className="absolute right-0 top-full z-20 mt-2 grid max-h-[calc(100dvh-5rem)] w-80 max-w-[calc(100vw-1.5rem)] gap-3 overflow-y-auto rounded-[1.75rem] bg-surface p-5 text-center text-sm shadow-xl">
          <p className="font-semibold">{t.publish.live}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {share && <img src={share.qr} alt="QR" className="mx-auto size-40 rounded-3xl" />}
          {share && visibility !== "private" && (
            <>
              <LinkName key={slug} appId={appId} slug={slug} onError={onError} onRenamed={(next) => void show(`${location.origin}/p/${next}`)} />
              <div className="flex justify-center gap-2">
                <a href={`https://wa.me/?text=${encodeURIComponent(share.url)}`} target="_blank" rel="noreferrer" className="rounded-full bg-success px-4 py-2 text-xs font-semibold text-white">WhatsApp</a>
                <CopyButton text={share.url} label={t.publish.copy} />
              </div>
            </>
          )}
          {visibility !== "none" && <PrivateLink appId={appId} slug={slug} onError={onError} onUrl={visibility === "private" ? (url) => void show(url) : undefined} />}
          <button type="button" onClick={() => setOpen(false)} className="text-xs text-muted">{t.publish.close}</button>
        </div>
      )}
    </div>
  );
}
