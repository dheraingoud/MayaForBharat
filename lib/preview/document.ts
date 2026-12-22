// Sandboxed HTML document that runs a bundled app and talks to its parent.
import { FONT_LINK } from "../scaffold/fonts";
import { PACKAGES } from "./packages";
import { PROBE } from "./probe";

const BRIDGE = `${PROBE}
const report = (type, detail) => parent.postMessage({ source: "maya-preview", type, detail }, "*");
addEventListener("error", (event) => report("error", String(event.message)));
addEventListener("unhandledrejection", (event) => report("error", String(event.reason)));
const log = console.error;
console.error = (...args) => { report("error", args.map(String).join(" ").slice(0, 600)); log(...args); };
for (const level of ["log", "info", "warn"]) {
  const write = console[level];
  console[level] = (...args) => { report("log", args.map(String).join(" ").slice(0, 300)); write(...args); };
}
const check = (attempt) => setTimeout(() => {
  const root = document.getElementById("root");
  const text = root ? root.innerText.trim() : "";
  if (text) report("rendered", text.slice(0, 200));
  else if (attempt < 6) check(attempt + 1);
  else report("blank", "");
}, 700);
addEventListener("load", () => check(0));
let selecting = false;
addEventListener("click", (event) => {
  if (!selecting) return;
  event.preventDefault();
  event.stopPropagation();
  selecting = false;
  const node = event.target;
  report("selected", JSON.stringify({ tag: node.tagName.toLowerCase(), text: (node.innerText || node.alt || "").slice(0, 120), classes: String(node.className).slice(0, 200) }));
}, true);
addEventListener("message", async (event) => {
  if (event.source !== parent || event.data?.source !== "maya-host") return;
  if (event.data.type === "select") selecting = true;
  if (event.data.type === "probe") report("probe", JSON.stringify(await probe()));
  if (event.data.type === "capture") {
    try {
      const { toJpeg } = await import("https://esm.sh/html-to-image@1.11.13");
      report("screenshot", await toJpeg(document.body, { quality: 0.7, pixelRatio: event.data.detail === "share" ? 2 : 1, skipFonts: event.data.detail !== "share", cacheBust: true }));
    } catch (error) {
      report("screenshot", "");
    }
  }
});
`;

export const inline = (code: string, tag = "script") =>
  code.replace(new RegExp(`</(${tag})`, "gi"), String.raw`<\/$1`);

const JSON_LT = `${String.fromCharCode(92)}u003c`;
export const safeJson = (value: unknown) => JSON.stringify(value).replaceAll("<", JSON_LT);

export type PreviewOptions = { css?: string; config?: { appId: string; endpoint: string } };

export function previewDocument(code: string, { css = "", config }: PreviewOptions = {}): string {
  const data = config ? `<script>window.__MAYA__ = ${safeJson(config)}</script>` : "";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${FONT_LINK}
<script type="importmap">${JSON.stringify({ imports: PACKAGES })}</script>
<script>${BRIDGE}</script>${data}
<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
<style type="text/tailwindcss">${inline(css, "style")}</style>
</head><body><div id="root"></div>
<script type="module">${inline(code)}</script>
</body></html>`;
}
