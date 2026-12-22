// OpenAI-compatible NVIDIA NIM provider that rotates keys on rate limits.
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createKeyPool, readNvidiaKeys, type KeyPool } from "./keys";

export const NIM_BASE_URL = "https://integrate.api.nvidia.com/v1";
const RETRYABLE = new Set([429, 500, 502, 503, 504, 529]);
const COOLDOWN_MS = 20_000;

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

let shared: KeyPool | undefined;
export const sharedPool = () => (shared ??= createKeyPool(readNvidiaKeys(process.env), { perMinute: 40 }));

export function rotatingFetch(pool: KeyPool, impl: typeof fetch = fetch, sleep = pause): typeof fetch {
  return async (input, init) => {
    let last: Response | undefined;
    const round = async () => {
      for (let attempt = 0; attempt < pool.size; attempt++) {
        const key = pool.acquire();
        if (!key) return;
        const headers = new Headers(init?.headers);
        headers.set("authorization", `Bearer ${key}`);
        last = await impl(input, { ...init, headers });
        if (!RETRYABLE.has(last.status)) return;
        if (last.status === 429) pool.cooldown(key, COOLDOWN_MS);
      }
    };
    await round();
    const wait = pool.readyIn();
    if (wait > 0 && (!last || RETRYABLE.has(last.status))) {
      await sleep(wait);
      init?.signal?.throwIfAborted();
      await round();
    }
    return last ?? new Response("All NVIDIA keys are rate limited", { status: 429 });
  };
}

export function createNim(pool: KeyPool = sharedPool(), impl: typeof fetch = fetch) {
  return createOpenAICompatible({
    name: "nim",
    baseURL: NIM_BASE_URL,
    fetch: rotatingFetch(pool, impl),
  });
}
