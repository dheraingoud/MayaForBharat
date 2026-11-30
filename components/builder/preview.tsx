"use client";
// Live preview of a generated app in a sandboxed iframe, with its status.
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { previewState, readPreviewMessage, type PreviewMessage, type PreviewState } from "@/lib/preview/messages";
import type { PreviewOptions } from "@/lib/preview/document";
import { useBundle } from "@/lib/preview/use-bundle";

export type PreviewHandle = { send: (type: "select" | "capture" | "navigate" | "probe", detail?: string) => void };

type Props = {
  files: Record<string, string>;
  config?: PreviewOptions["config"];
  width?: "phone" | "full";
  working?: boolean;
  onState?: (state: PreviewState) => void;
  onMessage?: (message: PreviewMessage) => void;
};

export const Preview = forwardRef<PreviewHandle, Props>(function Preview({ files, config, width = "full", working = false, onState, onMessage }, ref) {
  const { html, errors, version, unavailable } = useBundle(files, config, working);
  const frame = useRef<HTMLIFrameElement>(null);
  const unseen = useRef<HTMLIFrameElement>(null);
  const [probing, setProbing] = useState(false);
  const [live, setLive] = useState<{ version: number; state: PreviewState }>({ version: 0, state: previewState() });
  const handlers = useRef({ onState, onMessage });

  useEffect(() => {
    handlers.current = { onState, onMessage };
  });

  useImperativeHandle(ref, () => ({
    send: (type, detail) => {
      if (type === "probe") setProbing(true);
      else frame.current?.contentWindow?.postMessage({ source: "maya-host", type, detail }, "*");
    },
  }), []);

  useEffect(() => {
    const listen = (event: MessageEvent) => {
      const message = readPreviewMessage(event.data);
      if (!message) return;
      if (unseen.current && event.source === unseen.current.contentWindow) {
        if (message.type !== "probe") return;
        setProbing(false);
        handlers.current.onMessage?.(message);
        return;
      }
      if (event.source !== frame.current?.contentWindow) return;
      handlers.current.onMessage?.(message);
      setLive((previous) => ({ version, state: previewState(previous.version === version ? previous.state : undefined, message) }));
    };
    addEventListener("message", listen);
    return () => removeEventListener("message", listen);
  }, [version]);

  const state: PreviewState = errors.length ? { status: unavailable ? "unavailable" : "error", errors } : live.version === version ? live.state : previewState();

  useEffect(() => {
    if (version > 0) handlers.current.onState?.(state);
  }, [version, state.status, state.errors.join("\n")]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <p data-testid="preview-status" role="status" className="sr-only">{state.status}</p>
      <iframe
        key={version}
        ref={frame}
        title="App preview"
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms"
        srcDoc={html}
        className={`min-h-0 flex-1 bg-white ${width === "phone" ? "mx-auto my-3 w-[390px] max-w-full rounded-[2.25rem] shadow-2xl" : "w-full rounded-[1.4rem]"}`}
      />
      {probing && createPortal(
        <iframe
          ref={unseen}
          title="Behaviour check"
          aria-hidden
          tabIndex={-1}
          sandbox="allow-scripts"
          srcDoc={html}
          onLoad={() => setTimeout(() => unseen.current?.contentWindow?.postMessage({ source: "maya-host", type: "probe" }, "*"), 2000)}
          className="pointer-events-none fixed top-0 left-0 -z-10 h-[900px] w-[1280px] opacity-0"
        />,
        document.body,
      )}
    </div>
  );
});
