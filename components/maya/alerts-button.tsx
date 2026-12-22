"use client";
// Turns notifications for new entries on or off in this browser.
import { useMutation, useQuery } from "convex/react";
import { Bell, BellRing } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/convex/_generated/api";
import { useLanguage } from "./language";

const supported = () => "serviceWorker" in navigator && "PushManager" in window;

export function AlertsButton({ onError }: { onError: (message: string) => void }) {
  const { t } = useLanguage();
  const publicKey = useQuery(api.alerts.publicKey);
  const turnOn = useMutation(api.alerts.turnOn);
  const turnOff = useMutation(api.alerts.turnOff);
  const [device, setDevice] = useState<PushSubscription | null>(null);

  useEffect(() => {
    if (!supported()) return;
    void navigator.serviceWorker.getRegistration().then((found) => found?.pushManager.getSubscription()).then((found) => setDevice(found ?? null));
  }, []);

  if (!publicKey) return null;

  const enable = async () => {
    if (!supported()) return onError(t.alerts.install);
    if ((await Notification.requestPermission()) !== "granted") return onError(t.alerts.blocked);
    await navigator.serviceWorker.register("/sw.js");
    const { pushManager } = await navigator.serviceWorker.ready;
    const next = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
    const { endpoint, keys } = next.toJSON();
    await turnOn({ endpoint: endpoint!, p256dh: keys!.p256dh, auth: keys!.auth });
    setDevice(next);
  };

  const disable = async () => {
    await turnOff({ endpoint: device!.endpoint });
    await device!.unsubscribe();
    setDevice(null);
  };

  const toggle = () => void (device ? disable() : enable()).catch((error: { data?: string; message: string }) => onError(error.data ?? error.message));
  const Icon = device ? BellRing : Bell;

  return (
    <button type="button" aria-pressed={!!device} onClick={toggle} className={`flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-xs font-semibold transition hover:text-accent active:scale-[0.98] ${device ? "text-accent" : ""}`}>
      <Icon className="size-3.5" />
      {device ? t.alerts.on : t.alerts.off}
    </button>
  );
}
