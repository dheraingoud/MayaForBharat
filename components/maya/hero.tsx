"use client";
// Voice-first hero: cycling MAYA wordmark, mic and idea composer.
import { ArrowUp } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { useLanguage } from "./language";
import { MicButton, type Transcribe } from "./mic-button";

const SCRIPTS = ["MAYA", "माया", "మాయ", "மாயா", "ਮਾਇਆ", "মায়া", "മായ"];
const CYCLE_MS = 2200;
const EASE = [0.16, 1, 0.3, 1] as const;

function Wordmark() {
  const still = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (still) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % SCRIPTS.length), CYCLE_MS);
    return () => clearInterval(timer);
  }, [still]);

  return (
    <h1 aria-label="MAYA" className="flex h-[1.25em] items-center font-display text-[clamp(52px,10vw,120px)] font-extrabold leading-none text-accent">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={SCRIPTS[index]}
          aria-hidden
          initial={{ opacity: 0, y: 10, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.97 }}
          transition={{ duration: 0.35, ease: EASE }}
        >
          {SCRIPTS[index]}
        </motion.span>
      </AnimatePresence>
    </h1>
  );
}

export function Hero({ onBuild, transcribe }: { onBuild: (idea: string) => void; transcribe: Transcribe }) {
  const { t } = useLanguage();
  const [idea, setIdea] = useState("");
  const ready = idea.trim() !== "";

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (ready) onBuild(idea.trim());
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    submit(event);
  };

  return (
    <section className="flex min-h-[calc(100dvh-7rem)] flex-col items-center justify-center gap-6 px-5 pb-8 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">{t.hero.label}</p>
      <Wordmark />
      <p className="text-base text-muted sm:text-lg">{t.hero.tagline}</p>

      <div className="relative flex items-center justify-center">
        <span aria-hidden className="pointer-events-none absolute size-28 rounded-full bg-radial from-accent/10 to-transparent" />
        <MicButton transcribe={transcribe} onText={(text) => setIdea((current) => `${current} ${text}`.trim())} />
      </div>

      <form onSubmit={submit} className="w-full max-w-xl">
        <div className="flex items-end gap-2 rounded-2xl border border-line bg-surface py-1.5 pl-4 pr-1.5 transition focus-within:border-accent/50 focus-within:ring-3 focus-within:ring-accent/10">
          <textarea
            value={idea}
            onChange={(event) => setIdea(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder={t.hero.placeholder}
            aria-label={t.hero.placeholder}
            rows={1}
            maxLength={2000}
            className="field-sizing-content max-h-48 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-left text-[15px] text-ink outline-none placeholder:text-faint"
          />
          <button
            type="submit"
            disabled={!ready}
            aria-label={t.hero.build}
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-white transition hover:bg-accent-hover active:scale-95 disabled:bg-line disabled:text-faint"
          >
            <ArrowUp className="size-4" strokeWidth={2.5} />
          </button>
        </div>
      </form>

      <div className="flex max-w-xl flex-wrap items-center justify-center gap-2">
        <p className="w-full text-xs text-muted">{t.hero.examples}</p>
        {t.hero.ideas.map((example) => (
          <button key={example.label} type="button" onClick={() => setIdea(example.idea)}
            className="rounded-full bg-surface px-4 py-2 text-sm text-ink transition hover:text-accent active:scale-[0.98]">
            {example.label}
          </button>
        ))}
      </div>
    </section>
  );
}
