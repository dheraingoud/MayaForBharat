# S0 Foundation Implementation Plan

**Goal:** Strict, tested Next 16 + Convex repo with a rotating NIM client, and four spikes that confirm the risky choices.

**Spec:** docs/superpowers/specs/2026-11-26-maya-design.md

## Global Constraints
- NVIDIA NIM models only. AI SDK 7. TypeScript strict. Bun. Dev port 4000.
- No inline comments; file header of at most two lines.
- Local commits only. Never push.
- Never point Convex at app-maya's deployment.

## Tasks
- [ ] Tooling: scripts `typecheck`, `test`, `lint`, `build`; vitest config. Verify: all exit 0.
- [ ] `convex/llm/keys.ts` `createKeyPool(keys, {perMinute, now})` -> `acquire()`, `cooldown(key, ms)`. Tests: rotation, per-minute cap, cooldown skip, empty pool throws.
- [ ] `convex/llm/nim.ts` `createNim(pool, fetchImpl)` provider that swaps the Authorization key and retries the next key on 429/503. Tests with a fake fetch.
- [ ] `convex/llm/models.ts` role registry; `scripts/nim-models.ts` fails if an id is absent from /v1/models.
- [ ] Spike tools: streamed write_file/edit_file on candidate models; record results in docs/decisions.md.
- [ ] Spike preview: esbuild-wasm + esm.sh + Tailwind browser renders a 3-file React app in a sandboxed iframe.
- [ ] Spike checks: typescript + esbuild on a virtual file system inside a Convex node action (local deployment).
- [ ] Spike ASR: hosted NIM Hindi transcription.
