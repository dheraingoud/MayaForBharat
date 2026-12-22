"use client";
// The builder screen: full-height chat rail beside the live app and its toolbar.
import { useAction, useMutation, useQuery } from "convex/react";
import { Database, Home, Moon, PanelLeft, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { briefSchema, type Brief } from "@/convex/pipeline/brief";
import type { PreviewMessage, PreviewRoute, PreviewState } from "@/lib/preview/messages";
import { LanguageToggle, useLanguage } from "../maya/language";
import { ChatPanel } from "./chat-panel";
import { coverFrom } from "@/lib/publish/cover";
import { Console, type ConsoleLine } from "./console";
import { Preview, type PreviewHandle } from "./preview";
import { PreviewToolbar } from "./preview-toolbar";
import { PublishButton } from "./publish-button";

const MAX_AUTO_FIXES = 2;
const ICON_BUTTON = "grid size-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface hover:text-ink active:scale-95";

const parseBrief = (json?: string): Brief | null => {
  const parsed = briefSchema.safeParse(json ? JSON.parse(json) : null);
  return parsed.success ? parsed.data : null;
};

const describeSelection = (detail: string) => {
  const { tag, text } = JSON.parse(detail) as { tag: string; text: string };
  return `${tag} "${text.split(String.fromCharCode(10)).join(" ").slice(0, 60)}"`;
};

export function Workbench({ appId }: { appId: Id<"apps"> }) {
  const { t } = useLanguage();
  const { resolvedTheme, setTheme } = useTheme();
  const state = useQuery(api.builder.state, { appId });
  const approve = useMutation(api.builder.approve);
  const send = useMutation(api.builder.send);
  const stop = useMutation(api.builder.stop);
  const retry = useMutation(api.builder.retry);
  const restore = useMutation(api.builder.restore);
  const fix = useMutation(api.builder.fix);
  const speech = useAction(api.speech.transcribe);
  const review = useAction(api.review.run);
  const coverUpload = useMutation(api.publish.coverUpload);
  const setCover = useMutation(api.publish.setCover);
  const captured = useRef("");
  const takingCover = useRef(false);
  const watched = useRef("");

  const preview = useRef<PreviewHandle>(null);
  const autoFixes = useRef(0);
  const [seen, setSeen] = useState<PreviewState>({ status: "loading", errors: [] });
  const [logs, setLogs] = useState<string[]>([]);
  const [selection, setSelection] = useState("");
  const [pointing, setPointing] = useState(false);
  const [phone, setPhone] = useState(false);
  const [route, setRoute] = useState<PreviewRoute | null>(null);
  const [reloads, setReloads] = useState(0);
  const [chatHidden, setChatHidden] = useState(false);
  const [tab, setTab] = useState<"chat" | "preview">("chat");
  const [notice, setNotice] = useState("");

  const problems = seen.status === "error" ? seen.errors : seen.status === "blank" ? ["The page renders blank"] : [];
  const unavailable = seen.status === "unavailable" ? seen.errors : [];
  const turnState = state?.turn ? `${state.turn._id} ${state.turn.status}` : "";

  useEffect(() => {
    const turn = state?.turn;
    if (!turn) return;
    if (turn.status === "running") {
      watched.current = turn._id;
      return;
    }
    if (turn.status !== "done" || watched.current !== turn._id) return;
    const fresh = turn.kind === "build" || turn.kind === "review";
    if (seen.status === "rendered" && fresh && captured.current !== turn._id) {
      captured.current = turn._id;
      preview.current?.send("probe");
    }
    const broken = seen.status === "error" || (seen.status === "blank" && fresh);
    if (broken && turn.kind !== "fix" && autoFixes.current < MAX_AUTO_FIXES) {
      autoFixes.current++;
      watched.current = "";
      void fix({ appId, errors: problems }).catch((error: { message: string }) => setNotice(error.message));
    }
  }, [turnState, seen]); // eslint-disable-line react-hooks/exhaustive-deps

  const signature = state ? JSON.stringify(state.files) : "{}";
  const files = useMemo(() => JSON.parse(signature) as Record<string, string>, [signature]);

  if (!state) return <div className="m-4 h-64 animate-pulse rounded-2xl bg-surface" />;

  const turn = state.turn;
  const running = turn?.status === "running";
  const hasApp = "src/app.config.tsx" in files;

  const lines: ConsoleLine[] = [
    ...(turn?.events ?? []).map((event): ConsoleLine => ({ kind: event.type === "check" ? "check" : "agent", text: event.type === "write" || event.type === "edit" ? `${event.type} ${event.text}` : event.text })),
    ...(turn?.status === "failed" ? turn.errors.map((text): ConsoleLine => ({ kind: "error", text })) : []),
    ...logs.map((text): ConsoleLine => ({ kind: "app", text })),
    ...[...problems, ...unavailable].map((text): ConsoleLine => ({ kind: "error", text })),
  ];

  const act = (work: Promise<unknown>) => {
    setNotice("");
    work.catch((error: { data?: string; message: string }) => setNotice(error.data ?? error.message));
  };

  const saveCover = async (screenshot: string) => {
    const [url, picture] = await Promise.all([coverUpload({ appId }), coverFrom(screenshot)]);
    const response = await fetch(url, { method: "POST", headers: { "content-type": picture.type }, body: picture });
    const { storageId } = (await response.json()) as { storageId: Id<"_storage"> };
    await setCover({ appId, cover: storageId });
  };

  const onMessage = (message: PreviewMessage) => {
    if (message.type === "screenshot" && takingCover.current) {
      takingCover.current = false;
      if (message.detail) void saveCover(message.detail).catch(() => {});
      return;
    }
    if (message.type === "log") setLogs((previous) => [...previous, message.detail].slice(-50));
    if (message.type === "probe" && !running) {
      const dead = JSON.parse(message.detail) as string[];
      if (dead.length && autoFixes.current < MAX_AUTO_FIXES) {
        autoFixes.current++;
        watched.current = "";
        act(fix({ appId, errors: dead }));
      } else preview.current?.send("capture");
    }
    if (message.type === "route") setRoute(JSON.parse(message.detail) as PreviewRoute);
    if (message.type === "screenshot" && message.detail && (turn?.kind === "build" || turn?.kind === "review")) {
      void review({ turnId: turn._id, image: message.detail }).catch(() => {});
    }
    if (message.type !== "selected") return;
    setSelection(describeSelection(message.detail));
    setPointing(false);
    setTab("chat");
  };

  const point = () => {
    preview.current?.send("select");
    setPointing(true);
    setTab("preview");
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas">
      <header className="flex h-12 shrink-0 items-center gap-1 px-3">
        <Link href="/" aria-label="MAYA" className={ICON_BUTTON}><Home className="size-4" /></Link>
        <button type="button" aria-label={t.builder.chat} aria-pressed={!chatHidden} onClick={() => setChatHidden(!chatHidden)} className={`${ICON_BUTTON} max-md:hidden`}>
          <PanelLeft className="size-4" />
        </button>
        <h1 className="min-w-0 truncate px-2 font-display text-sm font-semibold">{state.app.name}</h1>
        <div className="mx-auto flex gap-1 rounded-full bg-surface p-1 md:hidden">
          {(["chat", "preview"] as const).map((name) => (
            <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold ${tab === name ? "bg-canvas text-ink shadow-sm" : "text-muted"}`}>
              {t.builder[name]}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <div className="max-sm:hidden"><LanguageToggle /></div>
          <button type="button" aria-label={t.nav.theme} onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} className={`${ICON_BUTTON} max-sm:hidden`}>
            <Moon className="size-4 dark:hidden" />
            <Sun className="hidden size-4 dark:block" />
          </button>
          <Link href={`/dashboard/${appId}`} aria-label={t.live.manage} title={t.live.manage} className={ICON_BUTTON}><Database className="size-4" /></Link>
          {hasApp && (
            <PublishButton appId={appId} slug={state.app.slug} visibility={state.visibility} published={!!state.app.publishedVersion}
              disabled={running || state.app.status !== "ready" || problems.length > 0} onError={setNotice}
              onPublished={() => {
                if (state.visibility === "private") return;
                takingCover.current = true;
                preview.current?.send("capture", "share");
              }} />
          )}
        </div>
      </header>
      {notice && <p role="alert" className="mx-3 mb-2 rounded-full bg-surface px-4 py-2 text-sm text-accent">{notice}</p>}

      <div className="flex min-h-0 flex-1">
        <section className={`min-h-0 w-full md:w-[360px] md:shrink-0 xl:w-[400px] ${tab === "chat" ? "" : "max-md:hidden"} ${chatHidden ? "md:hidden" : ""}`}>
          <ChatPanel
            messages={state.messages}
            turn={turn}
            brief={parseBrief(state.app.brief)}
            selection={selection}
            transcribe={(audio) => speech({ audio })}
            onSend={(text) => {
              autoFixes.current = 0;
              act(send({ appId, text, selection: selection || undefined }));
              setSelection("");
            }}
            onStop={() => act(stop({ appId }))}
            onApprove={(brief) => act(approve({ appId, brief }))}
            onRetry={() => act(retry({ appId }))}
            onClearSelection={() => setSelection("")}
          />
        </section>

        <section className={`flex m-2 mt-0 min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[1.75rem] bg-surface shadow-[0_24px_60px_-32px_rgb(0_0_0/0.35)] ${tab === "preview" ? "" : "max-md:hidden"}`}>
          {hasApp ? (
            <>
              <PreviewToolbar
                route={route}
                phone={phone}
                pointing={pointing}
                running={running}
                versions={state.versions}
                liveUrl={state.app.publishedVersion ? `/p/${state.app.slug}${state.visibility === "private" && state.app.accessKey ? `?key=${state.app.accessKey}` : ""}` : ""}
                onNavigate={(to) => preview.current?.send("navigate", to)}
                onReload={() => {
                  setLogs([]);
                  setReloads(reloads + 1);
                }}
                onPhone={() => setPhone(!phone)}
                onPoint={point}
                onRestore={(versionId) => act(restore({ versionId: versionId as Id<"versions"> }))}
              />
              {pointing && <p className="mx-3 mb-2 rounded-full bg-accent/10 px-4 py-1.5 text-xs text-accent">{t.builder.pointing}</p>}
              <div className="min-h-0 flex-1 px-1.5">
                <Preview key={reloads} ref={preview} files={files} width={phone ? "phone" : "full"} working={running} onState={setSeen} onMessage={onMessage} />
              </div>
              {unavailable.length > 0 && <p role="alert" className="px-4 pb-1 text-xs text-accent">{t.builder.unavailable}</p>}
              <Console lines={lines} problems={problems.length} busy={running} onFix={() => act(fix({ appId, errors: problems }))} />
            </>
          ) : (
            <div className="grid flex-1 place-items-center p-8 text-center text-sm text-muted">
              <p className={running ? "animate-pulse" : ""}>{t.builder.empty}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
