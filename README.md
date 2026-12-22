# MAYA

Speak an idea in Hindi or English; MAYA plans it, builds a real React app on NVIDIA NIM models, previews it live, edits it by conversation and publishes it.

## Run locally
1. `bun install`
2. Copy `.env.example` to `.env.local` and add `NVIDIA_API_KEY_1..N`.
3. `CONVEX_AGENT_MODE=anonymous bunx convex dev` (keep running), then copy the keys into the deployment with `bunx convex env set NVIDIA_API_KEY_1 ...`.
4. Sign-in is Clerk. Put `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` in `.env.local`, create a Clerk JWT template named `convex`, and run `bunx convex env set CLERK_JWT_ISSUER_DOMAIN https://<your-app>.clerk.accounts.dev`.
   Scripts and browser tests run without signing in: set `MAYA_AUTH_OFF=1` in `.env.local` and `bunx convex env set MAYA_DEV_OWNER local-dev`. Never set either on a hosted deployment.
5. Phone alerts are optional: run `bunx web-push generate-vapid-keys`, then set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (your site address) with `bunx convex env set`. The nightly build result is in the `nightly` table.
6. `bun dev` serves http://localhost:4000.

## Checks
`bun run typecheck`, `bun run lint` and `bun run build`.
`bun run nim:models` fails if a configured model id left the NIM catalog.
After editing `kit/` or `templates/`, run `bun run scaffold`.

## Layout
- `app/`, `components/` — MAYA's screens
- `convex/` — data, owner checks, pipeline (`pipeline/`), NIM client (`llm/`)
- `kit/`, `templates/` — what generated apps are built from
- `lib/preview`, `lib/publish` — browser preview and server publishing
- `docs/decisions.md` — why things are the way they are

## Not production ready
Sign-in uses a Clerk development instance, NIM free tier only, no payments, no custom domains, no self-evolution.
