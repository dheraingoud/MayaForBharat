// Data SDK for generated apps: MAYA Data API when configured, in-memory otherwise.
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

export type Item<Data> = Data & { id: string; createdAt: number };
type Config = { appId: string; endpoint: string };
type Snapshot = { items: Item<object>[]; loading: boolean; error: string };

const EMPTY: Snapshot = { items: [], loading: false, error: "" };
const store = new Map<string, Snapshot>();
const listeners = new Set<() => void>();

const config = () => (globalThis as { __MAYA__?: Config }).__MAYA__;

const publish = (name: string, next: Partial<Snapshot>) => {
  store.set(name, { ...(store.get(name) ?? EMPTY), ...next });
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const record = <Data extends object>(data: Data): Item<Data> => ({ ...data, id: Math.random().toString(36).slice(2), createdAt: Date.now() });

export function resetMemoryStore() {
  store.clear();
}

async function request(name: string, init?: RequestInit) {
  const { appId, endpoint } = config()!;
  const response = await fetch(`${endpoint}/data?app=${encodeURIComponent(appId)}&collection=${encodeURIComponent(name)}`, init);
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? "Could not reach the server");
  return body;
}

const current = (name: string) => store.get(name)?.items ?? [];

const ownerOnly = (remote: boolean) => {
  if (remote) throw new Error("Only the owner can change records, from the MAYA dashboard");
};

type Loose = Record<string, any>;

export function useCollection<Data extends object = Loose>(name: string, seed: Data[] = []) {
  const [initial] = useState(seed);
  const remote = config() !== undefined;
  if (!remote && !store.has(name) && initial.length) store.set(name, { ...EMPTY, items: initial.map(record) });
  const snapshot = useSyncExternalStore(subscribe, () => store.get(name) ?? EMPTY, () => EMPTY);

  useEffect(() => {
    if (!remote) return;
    publish(name, { loading: true, error: "" });
    request(name)
      .then((body) => publish(name, { items: body.items.length ? body.items : initial.map(record), loading: false }))
      .catch((error: Error) => publish(name, error.message === "This list is private"
        ? { items: initial.map(record), loading: false }
        : { loading: false, error: error.message }));
  }, [name, remote, initial]);

  const add = useCallback(async (data: Data) => {
    const item = remote
      ? (await request(name, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) })).item
      : record(data);
    publish(name, { items: [...current(name), item] });
  }, [name, remote]);

  const update = useCallback(async (id: string, patch: Partial<Data>) => {
    ownerOnly(remote);
    publish(name, { items: current(name).map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  }, [name, remote]);

  const remove = useCallback(async (id: string) => {
    ownerOnly(remote);
    publish(name, { items: current(name).filter((item) => item.id !== id) });
  }, [name, remote]);

  const items = snapshot.items as Item<Data>[];
  return useMemo(() => ({ items, loading: snapshot.loading, error: snapshot.error, add, update, remove }), [items, snapshot, add, update, remove]);
}
