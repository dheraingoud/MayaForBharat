"use client";
// Builds a generated app in the browser with a single shared esbuild instance.
import { useEffect, useState } from "react";
import { composeApp, themeCss } from "../scaffold/compose";
import type { Bundle } from "./bundle";
import { previewDocument, type PreviewOptions } from "./document";
import { loadEngine } from "./engine";

export async function buildDocument(appFiles: Record<string, string>, config?: PreviewOptions["config"]) {
  const [{ bundlePreview }, esbuild] = await Promise.all([import("./bundle"), loadEngine()]);
  const result: Bundle = await bundlePreview(esbuild, composeApp(appFiles).files, "src/main.tsx");
  return result.errors.length
    ? { html: "", errors: result.errors }
    : { html: previewDocument(result.code, { css: themeCss, config }), errors: [] as string[] };
}

export function useBundle(appFiles: Record<string, string>, config?: PreviewOptions["config"], keepLastGood = false) {
  const [built, setBuilt] = useState<{ html: string; errors: string[]; version: number; unavailable?: boolean }>({ html: "", errors: [], version: 0 });
  const appId = config?.appId;
  const endpoint = config?.endpoint;

  useEffect(() => {
    let current = true;
    if (!("src/app.config.tsx" in appFiles)) return;
    buildDocument(appFiles, appId && endpoint ? { appId, endpoint } : undefined)
      .catch((error: unknown) => ({ html: "", errors: [String(error)], unavailable: true }))
      .then((next) => current && setBuilt((previous) => ((keepLastGood && next.errors.length && previous.html) || (next.html && next.html === previous.html) ? previous : { ...next, version: previous.version + 1 })));
    return () => {
      current = false;
    };
  }, [appFiles, appId, endpoint, keepLastGood]);

  return built;
}
