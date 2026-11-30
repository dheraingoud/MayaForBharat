# MAYA from zero — scratch plan (`MAYA/maya-frontend/`)

## Context

Idea only: small-business owners in India speak (Hindi/English) and MAYA builds them a real web app (shop catalog + WhatsApp orders, khata/billing, bookings, inventory), previews it live, edits it through conversation, and publishes it. Every decision below is re-made from zero; the only fixed constraint is **NVIDIA NIM models only**. User chose **real code output (React)** over a spec/catalog.

The old `app-maya/` is not used as a base or reference. `DESIGN.md` stays the brand spec for MAYA's own UI.

## Research that drives the design

- **v0** ([agent post](https://vercel.com/blog/how-we-made-v0-an-effective-coding-agent), [composite models](https://vercel.com/blog/v0-composite-model-family)):
  - Raw LLM code errors in about 10% of generations.
  - v0 wraps the base model in three layers: a dynamic system prompt (intent-detected, version-pinned knowledge, byte-stable for caching, a read-only example library), **LLM Suspense** (rewrites the stream as it arrives: imports, invalid lucide icons swapped via embedding nearest-match, long URLs replaced with placeholders), and **autofixers** (deterministic, such as deps → package.json and provider wrapping via AST, plus a small fast fixer model mid- and post-stream).
  - A Quick Edit model handles narrow edits.
- **fx0** ([repo](https://github.com/vercel-labs/fx0)):
  - The agent has a small fixed tool set: publish (whole document), edit (1–20 exact `old→new` replacements that must each match once), screenshot, ask_user_question (chips), and subagent.
  - A structural validator rejects bad output and the model must fix it.
  - Live preview streams from tool deltas, with a 64-step turn budget, and design.md is appended to the prompt.
- **Lovable** ([blog](https://lovable.dev/blog/how-we-built-lovable-and-why-we-keep-rebuilding-it)):
  - A predictable tool chain beats open-ended agents, and tagged file blocks were more reliable than native tool calling.
  - It runs incremental TypeScript checks and feeds the errors back to the model.
  - Tiny models pick the context files, and short retrieved "knowledge" rules (for example, never invent lucide icons) prevent recurring errors.
- **Small and open models:**
  - Full-app generation passes 27–38% of functional tests ([WebGen-Bench](https://arxiv.org/abs/2505.03733)).
  - What works: narrow scope, one opinionated stack, constrained output, named anti-patterns ([vercel design.md](https://vercel.com/design.md)), few-shot examples, and small iterative steps ([v0 way](https://vercel.com/academy/vercel-foundations/v0-way.md)).
  - Review should run as a separate pass ([web-design-guidelines skill](https://github.com/vercel-labs/agent-skills)).
- **Sandbox:** the WebContainer runtime is closed-source and needs a commercial licence for production. It also needs COOP/COEP headers and a minutes-long npm install. Vercel Sandbox is server-side and costs money per session.
- **NIM live catalog** ([/v1/models](https://integrate.api.nvidia.com/v1/models), 30 ids, Nov 2026):
  - `moonshotai/kimi-k3.1-pro`: tools, structured output, 1M context, vision.
  - Also live, and all support tool calling (per user): `nemotron-3.5-super-vl-120b-a12b` (vision), `nemotron-3.5-lightning-30b-a3b` and `glm-5.3-flash` (fast), `nemotron-3.5-bolt-e4b` (tiny), `minimax-m3.1-flash`.
  - Non-chat models: `nemotron-3.5-embed-1b`, `riva-translate-4b-instruct-v2`, `nemotron-3.5-content-safety`.
  - ASR runs on a separate endpoint: `parakeet-1.1b-rnnt-multilingual` supports Hindi.
  - Free tier: about 40 requests per minute per key. Dev rotates **6 keys** (`NVIDIA_API_KEY_1..6`), which is about 240 requests per minute combined.
- **AI SDK 7** (latest `ai@7.0.183`):
  - Node ≥22 and ESM-only.
  - `system` is renamed `instructions`, `onFinish` is renamed `onEnd`, and `stepCountIs` is renamed `isStepCount`.
  - `@ai-sdk/openai-compatible@3.0.96` matches its provider versions.
  - `@ai-sdk/workflow` `WorkflowAgent` 2.0.x gives durable agents.
- **Component sources (licences verified):**
  - Allowed: MIT or Apache, copy-paste source: shadcn/ui, coss ui (Origin UI), Tailark, HyperUI, Kibo UI, Tremor (Apache), Magic UI, motion-primitives, cult-ui.
  - `vercel/ai-elements` (Apache) will be deprecated at the end of November 2026 and replaced by its shadcn/ui version.
  - **Excluded:** react-bits (its Commons Clause forbids redistributing the components) and Aceternity (proprietary licence that forbids redistribution).

## Core strategy: "kit-first, constrained codegen"

Quality and reliability come from narrowing what the model must decide:
1. **Fixed scaffold, which the model never writes:** `index.html`, `main.tsx`, router, providers, Tailwind setup, theme tokens, and the data SDK. The model writes only `src/pages/**`, `src/components/**` and `src/app.config.ts` (routes and theme choice).
2. **MAYA Kit inside every generated app**, **curated from proven open-source sources, not invented**. Each component is copied as source, restyled to MAYA theme tokens, given typed props, and renamed under `@maya/kit`. Licence notices are kept in `kit/THIRD_PARTY_NOTICES.md`.
   - **Primitives:** shadcn/ui and coss ui. Button, Card, Input, Select, Sheet, Dialog, Tabs, Badge, Toast.
   - **Marketing and storefront blocks:** Tailark (Hero, Features, Testimonials, FAQ, Footer, CTA) and HyperUI e-commerce and marketing sections, ported from HTML to React (ProductGrid, ProductCard, CartSheet, Banner).
   - **App and data blocks:**
     - Tremor (Apache): StatCard, charts, tables, giving `InventoryTable` and `KhataLedger`.
     - Kibo UI: calendar and kanban, giving `BookingSlots` and `OrderBoard`.
   - **Motion accents, used sparingly:** Magic UI, motion-primitives, cult-ui.
   - **MAYA-original** only where no source exists: `WhatsAppButton`, `UpiQr`, `OrderForm` (built on shadcn form primitives).
   - S2 starts with a curation pass. Each candidate is scored on accessibility, mobile behaviour, Tailwind v4 fit, dependencies (must stay inside the allowlist), and how easily a model can use its props.
   - The model composes these through typed props instead of inventing UI. API docs are generated from `.d.ts` files and fed into the prompt.
3. **Locked dependency allowlist** at pinned versions (react, react-router, lucide-react, motion, date-fns, zod, clsx). Any other import is rewritten or rejected deterministically.
4. **Hosted data SDK** (`useCollection`, `addRecord`, `updateRecord`), backed by MAYA's API. No per-app database. The schema comes from the plan, with access rules for public create versus owner-only read.
5. **Business-category recipes:** curated example apps for kirana, tailor, dairy, pharmacy, salon, restaurant, tuition and other. The closest examples are retrieved by embedding and used as few-shot context.

## Generation pipeline (v0 composite + fx0 tool discipline, tuned for NIM)

```
voice ──ASR──► transcript ──router(tiny)──► intent: new | quick-edit | big-edit | question
new: planner(kimi, structured) ─► AppBrief card (owner confirms via chips)
   ─► context builder (dynamic prompt: kit docs + recipe few-shots + design rules/anti-patterns + invariants; byte-stable per intent)
   ─► generator(kimi) streams <file>/<edit> tags
   ─► Suspense transforms (in-stream) ─► files → live preview
   ─► deterministic autofix ─► checks (tsc + esbuild + runtime + blank-screen)
   ─► fixer(fast model) ≤3 rounds, round 3 escalates to kimi ─► visual review(VLM) 1 pass ─► version snapshot
```

- **Output protocol: native tool calls.** All live NIM chat models support tools. The tool set is small and fixed, in the fx0 style:
  - `write_file(path, content)` for new or small files.
  - `edit_file(path, edits[1..20] {old,new})`, an exact replacement where each `old` must match once (as in fx0's `edit_design`).
  - `read_file`, `list_files`, `run_checks`, `ask_owner(chips)`, `finish(summary)`.
  - Every tool uses a strict zod schema. Suspense runs on streamed tool-input deltas, so the live preview fills in while files are written.
  - A failed match or validation returns a structured error to the model.
  - Fallback if tool calls prove unreliable in the S0 eval: the tag protocol `<file>` / `<edit>`, run through the same parser contract.
- **Suspense layer** (a stream transformer, no model calls):
  - Normalizes imports to the allowlist and kit barrel.
  - Swaps invalid lucide icons for the nearest real export (embedding index built from real exports at build time).
  - Snaps kit component and prop names to the closest valid ones.
  - Normalizes paths into `src/**`, and replaces image URLs with placeholders before the model call, expanding them after.
- **Deterministic autofixers:** register missing routes in `app.config.ts`, add missing default exports, fix duplicate component names, check import and dependency closure, and fill in i18n keys.
- **Checks:**
  - Server: TypeScript via the compiler API on a virtual file system, with kit and React types preloaded, and an esbuild build. These run without a browser, so a build survives a closed tab.
  - Client: runtime errors and a blank-screen detector from the preview iframe through postMessage.
- **Fixer loop:** diagnostics plus only the offending files go to the fast model. There is a hard cap of 3 rounds plus 1 escalation. If the user presses stop, the loop stops immediately. The output contract forbids leaking internal wording ("errors found, fixing" is the only user-visible voice).
- **Visual review:** a screenshot from the preview (html-to-image at mobile and desktop widths) goes to `nemotron-3.5-super-vl`. The rubric uses DESIGN rules and named anti-patterns, and must return at most 5 concrete edits. One pass per build; skipped for quick edits.
- **Quick-edit route:** the tiny router classifies narrow asks (copy, colour, reorder, one section). A fast model edits only the selected element's file, using click-to-select in the preview to map DOM nodes to source via `data-maya-src` attributes the scaffold adds.
- **Budget:** at most 24 model calls per turn. A per-key token bucket and queue rotate across `NVIDIA_API_KEY_1..n`, and 429 and 503 errors back off. Mid-stream silence is caught by a watchdog: 30 s with no tokens aborts and restarts the stream, and a reasoning-only ceiling stops models that trickle reasoning without writing files.
- **Evals first:** 25 golden MSME prompts (Hindi and English). The score is passes checks, renders, the VLM rubric score, and calls/latency. The eval harness chooses which models fill each role; models aren't picked by assumption.

## Stack decisions (from zero)

| Concern | Choice | Why |
|---|---|---|
| MAYA web app | Next.js 16 (App Router), React 19, TypeScript strict, Bun | SSR for published shop pages and SEO, route handlers, Vercel-native |
| UI | Tailwind v4 `@theme` from DESIGN.md, shadcn/Radix primitives, `motion`, lucide | one token system, accessible primitives |
| Agentic chat panel | Conversation, Message, PromptInput, Reasoning, Tool and CodeBlock patterns copied from shadcn/ui's AI components (the AI Elements successor). Also forked from `MAYA/implementables/`, **copied as source under MAYA names, never installed or imported as packages**: `thinking-orbs` (agent states: listening/working/searching/solving/composing/shaping), `Amicro` (MagneticButton, TiltCard, CharacterStagger micro-interactions), `v0-sdk` react message/stream rendering patterns, `json-render` streaming-patch ideas for the AppBrief card | proven patterns, no third-party runtime coupling. Upstream licence headers kept in `THIRD_PARTY_NOTICES.md` |
| Backend / DB / realtime / storage / cron | **Convex** (+ the `@convex-dev/workflow` component for durable steps) | one platform: reactive streaming of files to the preview, durable jobs, file storage, crons, free tier |
| Heavy checks | Convex Node action with `typescript` + `esbuild` as external packages | no browser or sandbox needed, survives a closed tab (S0 spike gate) |
| Preview runtime | **In-browser:** esbuild-wasm in a Web Worker, import map pinned to esm.sh, `@tailwindcss/browser`, sandboxed iframe | instant, free, no WebContainer licence, no COOP/COEP, no npm install |
| Publish | Server esbuild + Tailwind v4 build, static bundle stored in Convex, served by Next at `/{slug}` and `slug.<domain>` via proxy rewrite | instant, no per-app Vercel deploy; export to GitHub/Vercel later |
| Generated-app data | MAYA Data API (Convex HTTP actions) plus the kit SDK, records stored as `{appId, collection, data}` with owner/public rules | owners get orders and inventory without databases |
| Auth (owners) | Clerk (Google + phone OTP) wired into Convex `ctx.auth` | phone-first users; app customers need no login |
| LLM access | **AI SDK 7** (`ai@7.x`, `instructions`, `onEnd`, `isStepCount`) + `@ai-sdk/openai-compatible@3.x` against NIM, a role-based model registry with fallback chains, key rotation across 6 keys | one client, swappable models; Node 24 LTS |
| ASR | NIM `parakeet-1.1b-rnnt-multilingual` (Hindi), server-side | NIM only (S0 spike: hosted gRPC/HTTP access) |
| Content-language help | `riva-translate-4b` for Hindi↔English copy in generated apps | bilingual apps |
| Safety | `nemotron-3.5-content-safety` on prompts and published content | public pages |
| Tests | Vitest (node + jsdom), Testing Library, Playwright e2e, eval harness script | |
| Dev | port 4000, own git repo in `maya-frontend/`, one commit per verified step | |

## Convex data model

`apps{ownerId, slug, name, brief, theme, status, liveVersion}` · `files{appId, path, content}` · `versions{appId, n, storageId, note, checks}` · `turns{appId, kind, status, events[], errorCategory, attempt, lastProgressAt}` · `messages{appId, role, text, turnId}` · `collections{appId, name, schema, rules}` · `records{appId, collection, data, createdAt}` · `builds{appId, version, storageId, status}`. Indexes are `by_owner`, `by_app`, `by_slug` and `by_app_collection`. Every function checks ownership.

## Repo layout

```
maya-frontend/
  app/(site)  app/(builder)/build/[appId]  app/(dashboard)  app/[slug] (published apps)  app/api/*
  components/{ui,maya,builder}      convex/{schema,apps,turns,files,data,publish,crons}.ts
  convex/pipeline/{router,planner,context,generate,suspense,autofix,check,fix,review}.ts
  kit/ (MAYA Kit source + d.ts docs)  templates/scaffold/  recipes/<category>/  evals/  e2e/
  docs/decisions.md (WHY notes; no inline comments)
```

## Sprints (one commit per verified step)

- **S0 Foundation + spike gate:**
  - Clean up my stray `app-maya/graphify-out/`.
  - Scaffold Next, Convex and Clerk, with a strict tsconfig and an env schema.
  - `scripts/nim-models` checks every registry id against `/v1/models`.
  - Spikes:
    - (a) Hindi ASR via hosted NIM.
    - (b) An esbuild-wasm + esm.sh + Tailwind-browser preview of a 3-file React app.
    - (c) A Convex Node action running tsc + esbuild on virtual files.
    - (d) Streamed `write_file`/`edit_file` tool calls through AI SDK 7, run on kimi, lightning, glm-flash and minimax-flash, compared against the tag-protocol fallback.
  - Any spike that fails gets its decision changed before S1.
- **S1 MAYA design system + shell:** DESIGN.md tokens (light and dark), Devanagari display type, the Waveform Stroke, voice button, nav, Hindi/English dictionary.
- **S2 Scaffold + MAYA Kit + Data SDK:**
  - A curation pass across the allowed sources, with a scorecard in `docs/kit-curation.md`.
  - About 12 blocks and 12 primitives copied and themed, 4 themes, and a `/kit` gallery.
  - Generated prop docs, the data API with rules, and kit render tests.
- **S2b Agentic chat panel:**
  - Builder chat built from shadcn AI component patterns.
  - Forks of thinking-orbs, Amicro and v0-sdk rendering patterns, copied into `components/builder/*` under MAYA names.
- **S3 Preview runtime:** the bundler worker, error bridge, blank detector, screenshot capture, and `data-maya-src` mapping.
- **S4 Pipeline v1:** router, planner, AppBrief card, context builder, generator, parser, Suspense, versions. Builds the eval harness with 25 prompts.
- **S5 Check and fix loop:** autofixers, server tsc/esbuild, the fixer with caps and stop, the watchdog, the key queue.
- **S6 Voice intake:** recorder, ASR, language detection, a voice-first landing flow.
- **S7 Edits:** chat, quick-edit routing, click-to-select, rollback.
- **S8 Visual review:** the VLM rubric pass and eval scoring.
- **S9 Publish:** server build, slug and subdomain serving, share via QR and WhatsApp, the owner dashboard (orders inbox, record editor).
- **S10 Hardening:** Playwright e2e with a mocked LLM, accessibility, mobile, safety, performance.
- **Later:** self-evolution (proposals from usage, approve, apply), code export to GitHub/Vercel, custom domains, UPI payments, a custom-HTML block.

## Verification

Per step: `bun run tsc --noEmit` = 0, `bun run test`, `bun run build`, and one browser snapshot on port 4000 for UI steps. Pipeline steps also run the eval subset, using live NIM only on small prompts. No looping sweeps or subagent reviews. Run `/design-taste-frontend-v1` and `/high-end-visual-design` before any UI step. No inline comments.

## Risks and setup

- **NIM free tier for dev:** 6 keys are rotated through a per-key token bucket. 429 and 503 errors cool that key down and move to the next. Turn budget cap is 24 calls.
- **Hosted ASR:** access may need gRPC (spike a). If it fails, the fallback is text-first while I report back.
- **Convex Node action packaging** for typescript and esbuild (spike c). The fallback is a Vercel Function for checks.
- **Env:** S0 copies `app-maya/.env.local` into `maya-frontend/.env.local` with a file copy. I never print the values. Keys the new stack doesn't use are left out of `.env.example`. New Convex and Clerk instances get new values if their names change.
- **Implementable and kit licences:** checked again at copy time. Anything without MIT, Apache or similar permissive terms is skipped.
