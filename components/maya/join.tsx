"use client";
// Asks once before sharing a person's name with an app, then sends them back signed in.
import { useAction, useQuery } from "convex/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/convex/_generated/api";
import { LanguageToggle, useLanguage } from "./language";

const BUTTON = "rounded-full bg-accent px-6 py-3 text-center text-sm font-semibold text-white transition hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50";

export function Join({ slug }: { slug: string }) {
  const { t } = useLanguage();
  const door = useQuery(api.members.door, { slug });
  const join = useAction(api.members.join);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const known = door?.status === "active";

  const enter = () =>
    join({ slug })
      .then((entry) => {
        if (entry.token) location.replace(`/p/${entry.slug}?member=${entry.token}`);
        else setBusy(false);
      })
      .catch((error: { data?: string; message: string }) => {
        setBusy(false);
        setProblem(error.data ?? error.message);
      });

  useEffect(() => {
    if (known) void enter();
  }, [known]); // eslint-disable-line react-hooks/exhaustive-deps

  if (door === undefined || (known && !problem)) return <div role="status" aria-label={t.join.opening} className="h-56 w-full max-w-md animate-pulse rounded-[2rem] bg-surface" />;

  const waiting = door?.status === "waiting";
  const removed = door?.status === "removed";

  return (
    <div className="grid w-full max-w-md gap-6">
      <section className="grid gap-5 rounded-[2rem] bg-surface p-8 shadow-[0_18px_44px_-30px_rgb(0_0_0/0.35)]">
        <h1 className="font-display text-2xl font-bold">{door ? door.name : t.join.missing}</h1>
        {door && <p className="leading-relaxed text-muted">{waiting ? t.join.waiting : removed ? t.join.removed : door.signedIn ? t.join.consent : t.join.intro}</p>}
        {door && !door.signedIn && <Link href={`/sign-in?redirect_url=${encodeURIComponent(`/join/${slug}`)}`} className={BUTTON}>{t.nav.signIn}</Link>}
        {door?.signedIn && door.status === "new" && (
          <button type="button" disabled={busy} className={BUTTON} onClick={() => {
            setBusy(true);
            setProblem("");
            void enter();
          }}>{t.join.agree}</button>
        )}
        {problem && <p role="alert" className="text-sm text-accent">{problem}</p>}
        {door && <a href={`/p/${door.slug}`} className="text-center text-sm text-muted hover:text-accent">{t.join.back}</a>}
      </section>
      <div className="mx-auto"><LanguageToggle /></div>
    </div>
  );
}
