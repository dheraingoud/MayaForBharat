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

export type PublishedApp = { appId: string; slug: string; endpoint: string; name: string; url: string; summary: string; language: string; theme: string; cover: string | null };

const BRAND: Record<string, string> = { saffron: "#b8430a", forest: "#1d6a42", ocean: "#08607f", rose: "#b0213f", midnight: "#101113" };

const REPORTER = `let sent = 0;
const report = (message) => {
  if (sent++ > 2 || /fetch|network|ResizeObserver/i.test(message)) return;
  const { appId, endpoint } = window.__MAYA__;
  fetch(endpoint + "/problem?app=" + appId, { method: "POST", body: JSON.stringify({ message, path: location.hash.slice(1).split("?")[0] || "/" }) }).catch(() => {});
};
addEventListener("error", (event) => report(String(event.message)));
addEventListener("unhandledrejection", (event) => report(String(event.reason)));
addEventListener("maya-crash", (event) => report(String(event.detail)));
addEventListener("load", () => setTimeout(() => { if (!document.getElementById("root").childElementCount) report("blank"); }, 8000));`;

const escape = (text: string) => text.replace(/&/g, "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

const shell = (title: string, body: string, head = "", language = "hi") =>
  `<!doctype html><html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)}</title>${head}</head><body>${body}</body></html>`;

function preview({ name, summary, url, cover, theme }: PublishedApp) {
  const brand = BRAND[theme] ?? BRAND.saffron;
  const letter = [...new Intl.Segmenter().segment(name)][0]?.segment ?? "M";
  const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${brand}"/><text x="32" y="44" font-family="sans-serif" font-size="34" font-weight="700" text-anchor="middle" fill="#fff">${escape(letter)}</text></svg>`;
  const tags = { "og:type": "website", "og:title": name, "og:description": summary, "og:url": url, ...(cover && { "og:image": cover, "og:image:width": "1200", "og:image:height": "630" }) };
  return [
    `<meta name="description" content="${escape(summary)}">`,
    `<meta name="theme-color" content="${brand}">`,
    `<meta name="twitter:card" content="${cover ? "summary_large_image" : "summary"}">`,
    ...Object.entries(tags).map(([property, content]) => `<meta property="${property}" content="${escape(content)}">`),
    `<link rel="canonical" href="${escape(url)}">`,
    `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icon)}">`,
  ].join("");
}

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

export const lockedPage = () => ({
  status: 403,
  headers: HEADERS,
  html: shell("Private app", `<main style="font:16px/1.6 system-ui,sans-serif;max-width:26rem;margin:20vh auto;padding:0 1.5rem"><h1 style="font-size:1.5rem">यह app private है</h1><p>जिसने यह app बनाई है, उनसे private link माँगें।</p><p>This app is private. Ask its owner for the private link.</p></main>`),
});

export async function publishedPage(appFiles: Record<string, string>, app: PublishedApp) {
  const { files } = composeApp(appFiles);
  const bundle = await bundlePreview(esbuild, files, "src/main.tsx", process.cwd());
  if (bundle.errors.length) {
    console.error("Published app did not bundle", app.appId, bundle.errors.slice(0, 5));
    return { status: 500, headers: HEADERS, html: shell(app.name, "<p>This app is being updated. Please try again soon.</p>") };
  }
  const head = [
    preview(app),
    FONT_LINK,
    `<style>${inline(await stylesheet(files), "style")}</style>`,
    `<script>window.__MAYA__ = ${safeJson({ appId: app.appId, endpoint: app.endpoint, slug: app.slug })};${REPORTER}</script>`,
  ].join("");
  return { status: 200, headers: HEADERS, html: shell(app.name, `<div id="root"></div><script type="module">${inline(bundle.code)}</script>`, head, app.language) };
}
