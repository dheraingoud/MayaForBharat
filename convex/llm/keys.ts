// Round-robin NVIDIA key pool with a per-key rolling minute budget and cooldowns.

export type KeyPool = {
  size: number;
  acquire: () => string | null;
  cooldown: (key: string, ms: number) => void;
  readyIn: () => number;
};

export function createKeyPool(
  keys: string[],
  { perMinute, now = Date.now }: { perMinute: number; now?: () => number },
): KeyPool {
  if (keys.length === 0) throw new Error("No NVIDIA API keys configured");
  const slots = keys.map((key) => ({ key, used: [] as number[], coolUntil: 0 }));
  let cursor = 0;

  return {
    size: slots.length,
    acquire() {
      const time = now();
      for (let step = 0; step < slots.length; step++) {
        const index = (cursor + step) % slots.length;
        const slot = slots[index];
        slot.used = slot.used.filter((stamp) => time - stamp < 60_000);
        if (slot.coolUntil > time || slot.used.length >= perMinute) continue;
        slot.used.push(time);
        cursor = index + 1;
        return slot.key;
      }
      return null;
    },
    readyIn: () => Math.max(0, Math.min(...slots.map((slot) => slot.coolUntil - now()))),
    cooldown(key, ms) {
      const slot = slots.find((candidate) => candidate.key === key);
      if (slot) slot.coolUntil = now() + ms;
    },
  };
}

export function readNvidiaKeys(env: Record<string, string | undefined>): string[] {
  return Object.keys(env)
    .filter((name) => /^NVIDIA_API_KEY(_\d+)?$/.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((name) => env[name]?.trim() ?? "")
    .filter((value, index, all) => value !== "" && all.indexOf(value) === index);
}
