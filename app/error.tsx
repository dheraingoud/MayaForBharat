"use client";
// Shown when a screen cannot load, for example an app that is not yours.
import Link from "next/link";

export default function ErrorScreen({ reset }: { reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 text-center">
      <h1 className="font-display text-2xl font-bold">यह page नहीं खुल सका · This page could not load</h1>
      <div className="flex gap-3">
        <button type="button" onClick={reset} className="rounded-full border border-line px-5 py-2 text-sm">Retry</button>
        <Link href="/dashboard" className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white">Dashboard</Link>
      </div>
    </main>
  );
}
