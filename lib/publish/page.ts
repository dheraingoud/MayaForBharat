// Builds the standalone HTML for a published app, isolated from MAYA's own origin.
import * as esbuild from "esbuild";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { compile } from "tailwindcss";
import { bundlePreview } from "../preview/bundle";
import { inline, safeJson } from "../preview/document";
import { composeApp, themeCss } from "../scaffold/compose";
import { FONT_LINK } from "../scaffold/fonts";

const HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "content-security-policy": "sandbox allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
};

const shell = (title: string, body: string, head = "") =>
  `<!doctype html><html lang="hi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title.replace(/&/g, "&amp;").replaceAll("<", "&lt;")}</title>${head}</head><body>${body}</body></html>`;

async function stylesheet(files: Record<string, string>) {
  const compiler = await compile(`@import "tailwindcss";\n${themeCss}`, {
    loadStylesheet: async () => {
      const path = join(process.cwd(), "node_modules", "tailwindcss", "index.css");
      return { path, base: join(path, ".."), content: await readFile(path, "utf8") };
    },
  });
  const candidates = Object.values(files).flatMap((source) => source.split(/[\s"'`{}<>=;,]+/));
  return compiler.build([...new Set(candidates)]);
}

export async function publishedPage(appFiles: Record<string, string>, name: string, config: { appId: string; endpoint: string }) {
  const { files } = composeApp(appFiles);
  const bundle = await bundlePreview(esbuild, files, "src/main.tsx", process.cwd());
  if (bundle.errors.length) {
    return { status: 500, headers: HEADERS, html: shell(name, "<p>This app is being updated. Please try again soon.</p>") };
  }
  const head = [
    FONT_LINK,
    `<style>${inline(await stylesheet(files), "style")}</style>`,
    `<script>window.__MAYA__ = ${safeJson(config)}</script>`,
  ].join("");
  return { status: 200, headers: HEADERS, html: shell(name, `<div id="root"></div><script type="module">${inline(bundle.code)}</script>`, head) };
}
