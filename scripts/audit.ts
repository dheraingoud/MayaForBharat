// Behaviour audit of the apps from the last eval run: bun scripts/audit.ts [screenshot-dir]
import { ConvexHttpClient } from "convex/browser";
import * as esbuild from "esbuild";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { bundlePreview } from "../lib/preview/bundle";
import { previewDocument } from "../lib/preview/document";
import { composeApp, themeCss } from "../lib/scaffold/compose";

const out = process.argv[2] ?? ".audit";
const client = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL ?? "http://127.0.0.1:3210");
const results: { name: string; appId: Id<"apps"> }[] = JSON.parse(readFileSync(".eval-results.json", "utf8"));
const documents: Record<string, string> = {};

for (const { name, appId } of results) {
  const state = await client.query(api.builder.state, { appId });
  if (!("src/app.config.tsx" in state.files)) continue;
  const bundle = await bundlePreview(esbuild, composeApp(state.files).files, "src/main.tsx");
  if (bundle.errors.length) console.log(name, "| does not bundle:", bundle.errors.slice(0, 3));
  else documents[name] = previewDocument(bundle.code, { css: themeCss });
}

mkdirSync(out, { recursive: true });
writeFileSync(`${out}/documents.json`, JSON.stringify(documents));
spawnSync("node", ["scripts/audit-browser.mjs", out], { stdio: "inherit" });
process.exit(0);
