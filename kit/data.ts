// Data SDK for generated apps: MAYA Data API when configured, in-memory otherwise.
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

export type Item<Data> = Data & { id: string; createdAt: number };
type Config = { appId: string; endpoint: string; slug?: string };
type Snapshot = { items: Item<object>[]; loading: boolean; error: string; canEdit: boolean };

const EMPTY: Snapshot = { items: [], loading: false, error: "", canEdit: false };
const SIGN_IN = "Sign in to continue";
const store = new Map<string, Snapshot>();
const listeners = new Set<() => void>();

export const config = () => (globalThis as { __MAYA__?: Config }).__MAYA__;

const address = (name: string) => new URLSearchParams(globalThis.location?.search).get(name) ?? "";
export const privateKey = () => address("key");
export const accessToken = () => privateKey() || address("member");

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

export const photoTarget = () => {
  const app = config();
  return app && { ...app, key: privateKey() };
};

export function resetMemoryStore() {
  store.clear();
}

async function request(target: { collection: string } | { id: string }, method = "GET", data?: object) {
  const { appId, endpoint } = config()!;
  const key = accessToken();
  const response = await fetch(`${endpoint}/data?${new URLSearchParams({ app: appId, ...target })}`, {
    method,
    headers: { ...(key && { authorization: `Bearer ${key}` }), ...(data && { "content-type": "application/json" }) },
    body: data && JSON.stringify(data),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? "Could not reach the server");
  return body;
}

const current = (name: string) => store.get(name)?.items ?? [];

const ownerOnly = (canEdit: boolean) => {
  if (!canEdit) throw new Error("You can only change your own entries");
};

type Loose = Record<string, any>;

export function useCollection<Data extends object = Loose>(name: string, seed: Data[] = []) {
  const [initial] = useState(seed);
  const remote = config() !== undefined;
  if (!remote && !store.has(name) && initial.length) store.set(name, { ...EMPTY, items: initial.map(record) });
  const snapshot = useSyncExternalStore(subscribe, () => store.get(name) ?? EMPTY, () => EMPTY);
  const canEdit = !remote || snapshot.canEdit;

  useEffect(() => {
    if (!remote) return;
    publish(name, { loading: true, error: "" });
    request({ collection: name })
      .then((body) => publish(name, { items: body.items.length || (accessToken() && !body.publicRead) ? body.items : initial.map(record), loading: false, canEdit: body.canEdit }))
      .catch((error: Error) => {
        if (error.message === SIGN_IN) return publish(name, { items: [], loading: false });
        if (error.message === "This list is private") return publish(name, { items: initial.map(record), loading: false });
        publish(name, { loading: false, error: error.message });
        dispatchEvent(new CustomEvent("maya-problem", { detail: "Data नहीं खुल पाया, page फिर से खोलें। · Could not load saved data, open the page again." }));
      });
  }, [name, remote, initial]);

  const add = useCallback(async (data: Data) => {
    const item = remote
      ? (await request({ collection: name }, "POST", data)).item
      : record(data);
    publish(name, { items: [...current(name), item] });
  }, [name, remote]);

  const update = useCallback(async (id: string, patch: Partial<Data>) => {
    ownerOnly(canEdit);
    if (remote) await request({ id }, "PATCH", patch);
    publish(name, { items: current(name).map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  }, [name, remote, canEdit]);

  const remove = useCallback(async (id: string) => {
    ownerOnly(canEdit);
    if (remote) await request({ id }, "DELETE");
    publish(name, { items: current(name).filter((item) => item.id !== id) });
  }, [name, remote, canEdit]);

  const items = snapshot.items as Item<Data>[];
  return useMemo(() => ({ items, loading: snapshot.loading, error: snapshot.error, canEdit, add, update, remove }), [items, snapshot, canEdit, add, update, remove]);
}
