"use client";
// Theme and width switches around the sample app preview.
import { useMemo, useState } from "react";
import { Preview } from "@/components/builder/preview";
import { Navigation } from "@/components/maya/navigation";
import { sampleApp } from "@/lib/scaffold/compose";

const THEMES = ["saffron", "forest", "ocean", "rose"] as const;

export function Gallery() {
  const [theme, setTheme] = useState<(typeof THEMES)[number]>("saffron");
  const [phone, setPhone] = useState(false);
  const files = useMemo(
    () => ({ ...sampleApp, "src/app.config.tsx": sampleApp["src/app.config.tsx"].replace('theme: "saffron"', `theme: "${theme}"`) }),
    [theme],
  );

  return (
    <>
      <Navigation />
      <main className="mx-auto flex h-[calc(100dvh-5rem)] max-w-6xl flex-col gap-3 px-4 py-4">
        <div className="flex flex-wrap items-center gap-2">
          {THEMES.map((name) => (
            <button key={name} type="button" aria-pressed={theme === name} onClick={() => setTheme(name)}
              className={`rounded-full border px-4 py-1.5 text-sm ${theme === name ? "border-accent text-accent" : "border-line text-muted"}`}>
              {name}
            </button>
          ))}
          <button type="button" aria-pressed={phone} onClick={() => setPhone(!phone)} className="rounded-full border border-line px-4 py-1.5 text-sm text-muted">
            {phone ? "Desktop" : "Phone"}
          </button>
        </div>
        <div className="min-h-0 flex-1">
          <Preview files={files} width={phone ? "phone" : "full"} />
        </div>
      </main>
    </>
  );
}
