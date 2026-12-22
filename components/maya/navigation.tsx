"use client";
// Floating pill navigation with language and theme switches.
import { Show, UserButton } from "@clerk/nextjs";
import { LayoutGrid, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { LanguageToggle, useLanguage } from "./language";

export function Navigation() {
  const { t } = useLanguage();
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <header className="sticky top-4 z-50 mx-auto mt-4 w-[95%] max-w-4xl">
      <nav className="flex items-center justify-between gap-3 rounded-full bg-surface/80 px-4 py-2.5 shadow-lg shadow-black/5 backdrop-blur-xl sm:px-6">
        <Link href="/" className="font-display text-lg font-bold tracking-wider">
          MAYA
        </Link>
        <div className="hidden items-center gap-7 text-sm font-medium text-muted md:flex">
          <Link href="/#features" className="transition hover:text-accent">{t.nav.features}</Link>
          <Link href="/dashboard" className="transition hover:text-accent">{t.nav.apps}</Link>
        </div>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <Show when="signed-in">
            <Link href="/dashboard" aria-label={t.nav.apps} className="rounded-full bg-canvas p-2 transition hover:text-accent md:hidden">
              <LayoutGrid className="size-4" />
            </Link>
          </Show>
          <button
            type="button"
            aria-label={t.nav.theme}
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="rounded-full bg-canvas p-2 transition hover:text-accent active:scale-95"
          >
            <Moon className="size-4 dark:hidden" />
            <Sun className="hidden size-4 dark:block" />
          </button>
          <Show when="signed-out">
            <Link href="/sign-in" className="shrink-0 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-hover sm:px-5">
              {t.nav.signIn}
            </Link>
          </Show>
          <Show when="signed-in">
            <UserButton />
          </Show>
        </div>
      </nav>
    </header>
  );
}
