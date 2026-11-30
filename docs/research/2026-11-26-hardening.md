# Hardening research

## What Vercel's repos do (fx0, vibe-coding-platform, platform-template, open-agents, v0 posts)
- fx0: tiny tool set, atomic exact-match edits, validator rejects bad output, reminders inside tool results, per-turn step budget.
- vibe-coding-platform: watches runtime errors and feeds a summary back, never reporting the same error twice.
- open-agents: verify after every change; a turn survives crashes and resumes.
- v0: success means a working preview, not an error or blank screen; streaming rewrites; deterministic autofixers before model fixers.
- platform-template: fixed pre-installed template, model only edits app files.

## Gaps found in our code
| # | Gap | Effect |
|---|-----|--------|
| 1 | Retry after a failed edit rebuilds from the idea | owner loses edits |
| 2 | Sweeper does not roll back; stopped turn has no retry | broken half-written app |
| 3 | Model failure after first write fails the turn | work thrown away |
| 4 | Model that changes nothing is not replaced | wasted turn |
| 5 | Fix prompt lacks idea and plan; files not inlined | weak repairs |
| 6 | New key pool per call; 500/504 not retried; no wait when all keys cool | avoidable failures |
| 7 | Type check stubs router, icons, motion and others | wrong APIs pass |
| 8 | Nothing enforces storage/fetch/form rules or collection names | orders silently rejected |
| 9 | One render crash blanks the whole app; only first route is verified | white screen for customers |
| 10 | Published pages load React from a CDN | white screen when CDN is slow or down |
| 11 | No eval harness | reliability unmeasured |

Generated code is never executed in the Convex action: that process holds the API keys. Render checks stay in the sandboxed iframe.

## Vercel products, verdict for MAYA
| Product | Verdict |
|---------|---------|
| Chat SDK + `@chat-adapter/whatsapp` | Biggest opportunity: order alerts and voice-note edits on WhatsApp. Needs a Meta Business number; replies limited to a 24h window, alerts need approved templates. |
| Sandbox (microVMs) | Later: headless render and screenshot check of generated apps without an open tab. Metered. |
| Vercel for Platforms | At deploy: `shop.<domain>` wildcard subdomains and custom domains. |
| BotID + WAF rate limit SDK | At deploy: protect public order forms. |
| Blob | When owners upload product photos (or Convex file storage). |
| Workflows / Queues | Skip: Convex already schedules and persists our turns. |
| AI Gateway | Skip: NIM only. |
| agent-eval idea | Adopt now as a golden-prompt script. |
| Hosting | Hobby is non-commercial; production needs Pro. |
