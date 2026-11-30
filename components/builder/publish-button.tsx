"use client";
// Publishes the app and offers the link, WhatsApp share and a QR code.
import { useMutation } from "convex/react";
import { toDataURL } from "qrcode";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useLanguage } from "../maya/language";

export function PublishButton({ appId, disabled, published, slug, onError }: { appId: Id<"apps">; disabled: boolean; published: boolean; slug: string; onError: (message: string) => void }) {
  const { t } = useLanguage();
  const publish = useMutation(api.publish.publish);
  const [share, setShare] = useState<{ url: string; qr: string } | null>(null);

  const go = async () => {
    try {
      await publish({ appId });
      const url = `${location.origin}/p/${slug}`;
      setShare({ url, qr: await toDataURL(url, { margin: 1, width: 200 }) });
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
      {share && (
        <div role="dialog" aria-label={t.publish.live} className="absolute right-0 top-full z-20 mt-2 grid w-64 gap-2 rounded-[1.75rem] bg-surface p-5 text-center text-sm shadow-xl">
          <p className="font-semibold">{t.publish.live}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={share.qr} alt="QR" className="mx-auto size-40 rounded-3xl" />
          <a href={share.url} target="_blank" rel="noreferrer" className="break-all text-xs text-accent">{share.url}</a>
          <a href={`https://wa.me/?text=${encodeURIComponent(share.url)}`} target="_blank" rel="noreferrer" className="rounded-full bg-success px-4 py-2 text-xs font-semibold text-white">WhatsApp</a>
          <button type="button" onClick={() => void navigator.clipboard.writeText(share.url)} className="rounded-full bg-canvas px-4 py-2 text-xs">{t.publish.copy}</button>
          <button type="button" onClick={() => setShare(null)} className="text-xs text-muted">{t.publish.close}</button>
        </div>
      )}
    </div>
  );
}
