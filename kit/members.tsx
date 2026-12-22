// MAYA Kit member accounts. MAYA runs the sign-in, so an app never asks for a password.
import { useSyncExternalStore, type ReactNode } from "react";
import { accessToken, config, privateKey } from "./data";
import { Button, Card, say } from "./ui";

type State = { member: { name: string } | null; loading: boolean };

let state: State = { member: null, loading: true };
let asked = false;
const listeners = new Set<() => void>();

const settle = (member: State["member"]) => {
  state = { member, loading: false };
  listeners.forEach((listener) => listener());
};

function load() {
  if (asked) return;
  asked = true;
  const app = config();
  if (!app) return settle({ name: say("You", "आप") });
  if (privateKey()) return settle({ name: say("Owner", "मालिक") });
  if (!accessToken()) return settle(null);
  fetch(`${app.endpoint}/me?app=${encodeURIComponent(app.appId)}`, { headers: { authorization: `Bearer ${accessToken()}` } })
    .then(async (response) => settle(response.ok ? await response.json() : null))
    .catch(() => settle(null));
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  load();
  return () => void listeners.delete(listener);
};

const signIn = () => {
  const slug = config()?.slug;
  if (slug) location.assign(`/join/${slug}`);
};

const signOut = async () => {
  const app = config();
  if (!app) return;
  await fetch(`${app.endpoint}/me?app=${encodeURIComponent(app.appId)}`, { method: "DELETE", headers: { authorization: `Bearer ${accessToken()}` } }).catch(() => {});
  location.assign(location.pathname);
};

export function useMember(): { member: { name: string } | null; loading: boolean; signIn: () => void; signOut: () => Promise<void> } {
  const current = useSyncExternalStore(subscribe, () => state, () => state);
  return { ...current, signIn, signOut };
}

export function MemberGate({ title = say("Sign in to continue", "आगे बढ़ने के लिए sign in करें"), description = say("You will only see your own things here.", "यहाँ आपको सिर्फ अपनी चीज़ें दिखेंगी।"), children }: { title?: string; description?: string; children: ReactNode }) {
  const { member, loading } = useMember();
  if (loading) return <div className="h-40 animate-pulse rounded-[var(--radius)] bg-surface" />;
  if (member) return <>{children}</>;
  return (
    <Card title={title} description={description} className="mx-auto w-full max-w-md text-center">
      <Button size="lg" onClick={signIn}>{say("Sign in", "Sign in करें")}</Button>
    </Card>
  );
}

export function MemberMenu() {
  const { member, loading } = useMember();
  if (loading) return null;
  if (!member) return <Button size="sm" variant="outline" onClick={signIn}>{say("Sign in", "Sign in करें")}</Button>;
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="font-medium">{member.name}</span>
      {!privateKey() && <Button size="sm" variant="ghost" onClick={() => void signOut()}>{say("Sign out", "Sign out")}</Button>}
    </div>
  );
}
