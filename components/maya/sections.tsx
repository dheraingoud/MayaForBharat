"use client";
// Landing sections below the hero: features, closing call to action and footer.
import { ArrowRight, Hammer, Mic, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { useLanguage } from "./language";

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
} as const;

export function Features() {
  const { t } = useLanguage();
  const steps = [
    { icon: Mic, ...t.features.speak },
    { icon: Hammer, ...t.features.build },
    { icon: Sparkles, ...t.features.improve },
  ];

  return (
    <section id="features" className="scroll-mt-24 px-5 py-24 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <motion.div {...reveal} className="mb-14 text-center">
          <h2 className="font-display text-3xl font-bold sm:text-5xl">{t.features.title}</h2>
          <p className="mt-4 text-muted sm:text-lg">{t.features.subtitle}</p>
        </motion.div>
        <div className="grid gap-6 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, description }) => (
            <motion.article key={title} {...reveal} className="rounded-3xl border border-line bg-surface p-8">
              <span className="mb-6 flex size-12 items-center justify-center rounded-2xl bg-accent/10 text-accent">
                <Icon className="size-6" strokeWidth={1.6} />
              </span>
              <h3 className="font-display text-xl font-semibold">{title}</h3>
              <p className="mt-3 leading-relaxed text-muted">{description}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ClosingCta({ onStart }: { onStart: () => void }) {
  const { t } = useLanguage();

  return (
    <section className="px-5 py-24 text-center sm:px-8">
      <motion.div {...reveal} className="mx-auto max-w-3xl">
        <h2 className="font-display text-3xl font-bold sm:text-5xl">{t.cta.title}</h2>
        <p className="mt-4 text-muted sm:text-lg">{t.cta.subtitle}</p>
        <button
          type="button"
          onClick={onStart}
          className="group mt-10 inline-flex items-center gap-3 rounded-full bg-accent py-3 pl-8 pr-3 font-semibold text-white transition hover:bg-accent-hover active:scale-[0.98]"
        >
          {t.cta.button}
          <span className="flex size-8 items-center justify-center rounded-full bg-white/20 transition group-hover:translate-x-0.5">
            <ArrowRight className="size-4" />
          </span>
        </button>
      </motion.div>
    </section>
  );
}

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-line px-5 py-12 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm text-muted sm:flex-row">
        <span className="font-display text-lg font-bold text-ink">MAYA</span>
        <p>{t.footer.note}</p>
        <p>© 2026 MAYA</p>
      </div>
    </footer>
  );
}
