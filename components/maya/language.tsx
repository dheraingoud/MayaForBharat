"use client";
// Language context persisted in localStorage, plus the Hindi/English switch.
import { createContext, useCallback, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { copy, type Language } from "@/lib/i18n";

const STORAGE_KEY = "maya-language";
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const read = (): Language => (localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "hi");

const LanguageContext = createContext<{ language: Language; setLanguage: (next: Language) => void } | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const language = useSyncExternalStore(subscribe, read, (): Language => "hi");
  const setLanguage = useCallback((next: Language) => {
    localStorage.setItem(STORAGE_KEY, next);
    listeners.forEach((listener) => listener());
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return <LanguageContext.Provider value={{ language, setLanguage }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage needs LanguageProvider");
  return { ...context, t: copy[context.language] };
}

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage();
  return (
    <div className="flex items-center gap-1 rounded-full bg-canvas p-1">
      {(["hi", "en"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={language === option}
          onClick={() => setLanguage(option)}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
            language === option ? "bg-surface text-accent shadow-sm" : "text-muted hover:text-ink"
          }`}
        >
          {option === "hi" ? "हिंदी" : "English"}
        </button>
      ))}
    </div>
  );
}
