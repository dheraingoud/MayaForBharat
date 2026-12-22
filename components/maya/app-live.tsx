"use client";
// How the live app is doing: address, visitors, crashes, taking it offline and earlier versions.
import { useMutation } from "convex/react";
import { ExternalLink, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { CopyButton } from "../builder/copy-button";
import { LinkName } from "../builder/link-name";
import { PrivateLink } from "../builder/private-link";
import { useLanguage } from "./language";

type Data = FunctionReturnType<typeof api.publish.data>;
type Props = { data: Data; act: (work: Promise<unknown>) => Promise<unknown>; onError: (message: string) => void };

function Visitors({ week }: { week: Data["week"] }) {
  const { t, language } = useLanguage();
  const total = week.reduce((sum, day) => sum + day.count, 0);
  const most = Math.max(1, ...week.map((day) => day.count));
  const weekday = (day: string) => new Date(day).toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", { weekday: "short" });

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <h3 className="text-sm text-muted">{t.live.visitors}</h3>
      <p className="font-display text-4xl font-bold tabular-nums">{total}</p>
      <ul className="mt-auto flex h-24 items-end gap-2">
        {week.map(({ day, count }) => (
          <li key={day} title={`${weekday(day)}: ${count}`} className="flex h-full flex-1 flex-col justify-end gap-1 text-center text-[11px] text-muted">
            <span className="sr-only">{count}</span>
            <span aria-hidden className={`min-h-1 rounded-md ${count ? "bg-accent" : "bg-line"}`} style={{ height: `${(count / most) * 100}%` }} />
            {weekday(day)}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AppLive({ data, act, onError }: Props) {
  const { t } = useLanguage();
  const router = useRouter();
  const unpublish = useMutation(api.publish.unpublish);
  const publish = useMutation(api.publish.publish);
  const goLiveWith = useMutation(api.publish.goLiveWith);
  const fix = useMutation(api.builder.fix);
  const { app, visibility, week, versions, problems } = data;
  const isLive = !!app.publishedVersion;
  const url = typeof location === "undefined" ? "" : `${location.origin}/p/${app.slug}`;

  const repair = async () => {
    await fix({ appId: app._id, errors: problems.map((problem) => `On page ${problem.path} of the live app: ${problem.message}`) });
    router.push(`/build/${app._id}`);
  };

  return (
    <div className="grid gap-4">
      {isLive && problems.length > 0 && (
        <section role="alert" className="flex flex-wrap items-center gap-4 rounded-[2rem] bg-accent/10 p-6">
          <TriangleAlert className="size-5 shrink-0 text-accent" strokeWidth={1.75} />
          <div className="min-w-48 flex-1">
            <h2 className="font-semibold">{t.live.broken}</h2>
            <p className="mt-1 text-sm text-muted">{t.live.brokenBody}</p>
          </div>
          <button type="button" onClick={() => void act(repair())} className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover active:scale-[0.98]">{t.live.repair}</button>
        </section>
      )}

      <section className="grid gap-8 rounded-[2rem] bg-surface p-6 shadow-[0_18px_44px_-30px_rgb(0_0_0/0.35)] md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:p-8">
        <div className="grid min-w-0 content-start gap-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <span aria-hidden className={`size-2.5 rounded-full ${isLive ? "bg-success" : "bg-faint"}`} />
              {isLive ? t.live.on : t.live.off}
            </h2>
            {isLive
              ? <button type="button" onClick={() => confirm(t.live.confirmStop) && void act(unpublish({ appId: app._id }))} className="text-sm text-muted hover:text-accent">{t.live.stop}</button>
              : app.status === "ready" && <button type="button" onClick={() => void act(publish({ appId: app._id }))} className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white transition hover:bg-accent-hover active:scale-[0.98]">{t.live.start}</button>}
          </div>
          {!isLive && <p className="text-sm text-muted">{t.live.offBody}</p>}
          {isLive && visibility !== "private" && (
            <>
              <LinkName key={app.slug} appId={app._id} slug={app.slug} onError={onError} />
              <div className="flex flex-wrap gap-2">
                <CopyButton text={url} label={t.publish.copy} />
                <a href={`https://wa.me/?text=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer" className="rounded-full bg-canvas px-4 py-2 text-xs font-semibold hover:text-accent">WhatsApp</a>
                <a href={url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-full bg-canvas px-4 py-2 text-xs font-semibold hover:text-accent">{t.apps.open}<ExternalLink className="size-3.5" /></a>
              </div>
            </>
          )}
          {isLive && visibility !== "none" && <PrivateLink appId={app._id} slug={app.slug} onError={onError} />}
        </div>
        {visibility !== "private" && <Visitors week={week} />}
      </section>

      {versions.length > 1 && (
        <details className="rounded-[2rem] bg-surface px-6 py-4">
          <summary className="cursor-pointer font-semibold">{t.live.earlier}</summary>
          <ul className="mt-3 divide-y divide-line">
            {versions.map((version) => (
              <li key={version._id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                <span className="min-w-40 flex-1 break-words">{version.note}</span>
                <span className="text-xs text-muted">{new Date(version._creationTime).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
                {version._id === app.publishedVersion
                  ? <span className="text-xs font-semibold text-success">{t.live.on}</span>
                  : <button type="button" onClick={() => confirm(t.live.confirmVersion) && void act(goLiveWith({ versionId: version._id }))} className="text-xs font-semibold text-accent">{t.live.makeLive}</button>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
