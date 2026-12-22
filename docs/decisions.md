# Decisions

## Models (spike 2026-11-26, streamed write_file + edit_file task)
| model | result | total |
|---|---|---|
| poolside/laguna-xs-2.1 | pass | 4.4s |
| nvidia/nemotron-3.5-lightning-30b-a3b | pass | 5.7s |
| nvidia/nemotron-3.5-super-vl-120b-a12b | pass | 6.2s |
| minimaxai/minimax-m3.1-flash | pass | 13.6s |
| nvidia/nemotron-3-ultra-550b-a55b | pass | 13.5s |
| mistralai/mistral-large-4-1t-a52b | pass | 52s |
| stepfun-ai/step-5-preview | pass, redundant calls | 54s |
| moonshotai/kimi-k3.1-pro | no response in 150s, two keys | - |
| z-ai/glm-5.3-flash | no response in 150s, two keys | - |

- Native tool calls work; the tag-protocol fallback is not needed.
- Tool input arrives in one delta per call, not token by token. The preview updates per finished file.
- Kimi and GLM stay out of the registry until they respond. Every model call needs a first-token timeout with fallback.

## Generator choice (race 2026-12-22, `scripts/race.ts`, two whole apps, errors before any repair)
| model | first try | total |
|---|---|---|
| thinkingmachines/inkling-2-mini (reasoning low) | 0, 0, 0, 0, 0, 1, 2 errors | 29-91s |
| nvidia/nemotron-3.5-super-vl-120b-a12b | 2 and 3 errors | 31-43s |
| nvidia/nemotron-3.5-lightning-30b-a3b | 14 and 15 errors | 66-80s |
| poolside/laguna-xs-2.1 | 2 and 11 errors | timed out at 170s |
| inkling-2-small, minimax-m3.1-flash, glm-5.3-flash, kimi-k3.1-pro, qwen4-35b-a3b | overloaded or no usable answer | - |

- Planner: nemotron-super breaks feature lists into pieces about half the time; reading them piece by piece took it from 7 of 14 to 8 of 8 in 6-12s. nemotron-3-ultra backs it up (once refused a wine club, sometimes times out). nemotron-lightning refused a pharmacy, a wine club and a bank quiz, so it never plans; inkling-2-mini calls plan and refuse together. An idea is turned away only when no planner accepts it.
- inkling-2-mini ignores `enable_thinking`; it needs `reasoning_effort: low`.
- One inkling run called finish without writing, so finish is refused until something is written.
- RecordBook, examples matched to the plan and spelled-out prop values cut super's expense app from 104s and 23 errors to 31s and 3.

## First builds write pages at once (2026-12-22)
One agent writing a five-file app took 417s, nearly all of it waiting for the model: 134s for the settings file, up to 140s of silence before a page and 45s to say it had finished. Now MAYA writes the settings, one call writes shared types and data, and all pages are written at once. A second model starts after 15s of no result and the first to finish wins. Writing took 80s (tuition, 4 pages), 134s (quiz, 4) and 72s (khata, 3). Edits still use one agent.

## Environment
- Dev port is 4000.
- Convex runs as a local deployment. app-maya's Convex URL and deploy key are deliberately not copied.
- Three distinct NVIDIA keys were found; the pool reads any NVIDIA_API_KEY_N.

## Preview (spike passed)
esbuild-wasm bundles in the browser; packages come from esm.sh through an import map; the iframe is sandboxed and reports render, blank and error events.

## Server checks (spike passed)
Convex installs an `externalPackages` entry on the hosted deployment only if code names it. Until 2026-12-22 the type packages were listed but never named, so every hosted build failed while local ones passed. `convex/pipeline/packages.ts` names them; after touching it, run `nightly:start` on the hosted deployment.
`convex/checks.ts` runs the TypeScript compiler in a Convex Node action with real React types. Third-party packages are stubbed as `any`; typescript, @types/react and csstype are external packages (convex.json).

## UI source
Hero from app-maya; navigation, background, sections and copy from maya-landing-page-clone.zip; hex colors replaced with theme tokens. Sora has no Devanagari glyphs, so Hind is the fallback.

## Speech (spike 2026-11-26)
- `nemotron-3-nano-omni-30b-a3b-reasoning` transcribes a WAV sent as `input_audio` to chat completions: 0.9s, exact, with `enable_thinking: false`.
- Hosted Parakeet and Whisper functions return 500 over REST (they expect gRPC).
- Tested with synthetic English speech only. Hindi accuracy needs a real recording before S6 ships.

## Auth
Clerk signs owners in; Convex trusts its `convex` JWT template. Private screens call `auth.protect()` in their layout, and every owner function checks the owner again. `requireOwner` also accepts the `MAYA_DEV_OWNER` variable of the Convex deployment as the owner. It is set only on the local deployment. Anyone who can reach a deployment with it set is that owner, so it must never be set on a hosted one.

## Kit curation
Primitives: shadcn/ui classes without Radix, so generated apps stay inside the package allowlist. Storefront blocks: HyperUI markup. Stats and bar list: Tremor. See kit/THIRD_PARTY_NOTICES.md.
Collections are private unless a rule says otherwise. Visitors can only create; edits are owner-only.

## Voice
The browser records, stops 4.5s after speech ends or at 30s, converts to 16 kHz WAV and calls `speech.transcribe`. Verified live with synthetic English (1.4s). Real Hindi and a real microphone are not verified.

## Live pipeline findings (2026-11-26)
- minimax reasons for minutes without calling a tool; with chat_template_kwargs enable_thinking=false a full build took 82s, super-vl 15s. Thinking is disabled for every role.
- Reasoning chunks do not count as progress for the stall watchdog (150s).
- 502/503 are model outages: try the next key but do not cool keys down. Only 429 cools a key.
- step-5-preview did not answer within 60s on any key and was removed.

## Publishing and safety
- Published apps are served at /p/{slug} with a CSP sandbox header (no allow-same-origin), so model-written code cannot read MAYA's storage or cookies.
- The preview iframe and published pages load packages from esm.sh.
- nemotron-3.5-content-safety returns 404 for this account, safety-guard timed out and nemoguard crashed, so the planner refuses disallowed ideas with a tool instead. This is a prompt-level guard, not a classifier.
- The visual reviewer misreads Hindi and placeholders sometimes; failed or stopped changes roll back to the last good version.
