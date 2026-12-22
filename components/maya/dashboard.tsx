"use client";
// Dashboard: the owner's apps, or an empty state.
import { useMutation, useQuery } from "convex/react";
import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { api } from "@/convex/_generated/api";
import { useLanguage } from "./language";
import { Navigation } from "./navigation";

const NEW = "inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white transition hover:bg-accent-hover";

export function Dashboard() {
  const { t } = useLanguage();
  const apps = useQuery(api.apps.list);
  const remove = useMutation(api.apps.remove);

  return (
    <>
      <Navigation />
      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-3xl font-bold sm:text-4xl">{t.apps.title}</h1>
          {!!apps?.length && <Link href="/" className={NEW}><Plus className="size-4" />{t.apps.newApp}</Link>}
        </div>

        {!apps && <div className="mt-10 h-40 animate-pulse rounded-3xl bg-surface" />}

        {apps?.length === 0 && (
          <div className="mt-10 flex flex-col items-center gap-3 rounded-3xl bg-surface px-6 py-20 text-center">
            <h2 className="font-display text-xl font-semibold">{t.apps.emptyTitle}</h2>
            <p className="max-w-sm text-muted">{t.apps.emptyBody}</p>
            <Link href="/" className={`mt-4 ${NEW}`}><Plus className="size-4" />{t.apps.newApp}</Link>
          </div>
        )}

        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {apps?.map((app) => (
            <li key={app._id} className="flex flex-col gap-3 rounded-[2rem] bg-surface p-6 shadow-[0_18px_44px_-30px_rgb(0_0_0/0.35)]">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-lg font-semibold">{app.name}</h2>
                <span className="rounded-full bg-canvas px-2.5 py-0.5 text-xs text-muted">{t.apps.status[app.status]}</span>
              </div>
              <p className="line-clamp-2 text-sm text-muted">{app.idea}</p>
              <div className="mt-auto flex items-center justify-between gap-3">
                <Link href={`/build/${app._id}`} className="text-sm font-semibold text-accent">{t.apps.open}</Link>
                <Link href={`/dashboard/${app._id}`} className="mr-auto text-sm text-muted hover:text-accent">{t.live.manage}</Link>
                <button type="button" aria-label={`${t.apps.remove} ${app.name}`}
                  onClick={() => confirm(`${t.apps.confirmRemove} ${app.name}`) && void remove({ appId: app._id })}
                  className="rounded-full p-2 text-faint hover:text-accent">
                  <Trash2 className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
