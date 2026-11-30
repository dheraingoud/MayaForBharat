// MAYA Kit page layout: containers, page headers, bento grids and stats.
import type { ReactNode } from "react";
import { cx } from "./ui";

export function Page({ className, children }: { className?: string; children: ReactNode }) {
  return <main className={cx("mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6 sm:py-14", className)}>{children}</main>;
}

export function PageHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="rise flex flex-wrap items-end justify-between gap-6">
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-3 w-fit rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand">{eyebrow}</p>}
        <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-balance sm:text-6xl">{title}</h1>
        {subtitle && <p className="mt-4 text-lg text-muted text-pretty">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-end gap-3 has-[input]:w-full [&>*:has(input)]:min-w-60 [&>*:has(input)]:flex-1 [&_div:has(>input)]:flex-1">{actions}</div>}
    </header>
  );
}

export function Bento({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 md:grid-cols-6 md:[grid-auto-flow:dense]">{children}</div>;
}

const SPAN = { third: "md:col-span-2", half: "md:col-span-3", wide: "md:col-span-4", full: "md:col-span-6", "one-third": "md:col-span-2", "two-thirds": "md:col-span-4" };
const TONE = { plain: "bg-surface", soft: "bg-brand-soft", brand: "bg-brand text-brand-ink [--muted:var(--brand-ink)]" };

export type BentoCardProps = {
  span?: keyof typeof SPAN;
  tall?: boolean;
  tone?: keyof typeof TONE;
  title?: string;
  description?: string;
  icon?: ReactNode;
  onClick?: () => void;
  className?: string;
  children?: ReactNode;
};

export function BentoCard({ span = "third", tall, tone = "plain", title, description, icon, onClick, className, children }: BentoCardProps) {
  const body = (
    <div className={cx("flex h-full flex-col gap-3 rounded-[calc(var(--radius)-0.25rem)] p-6", TONE[tone])}>
      {icon && <span className={cx("grid size-11 place-items-center rounded-2xl", tone === "brand" ? "bg-brand-ink/15" : "bg-brand-soft text-brand")}>{icon}</span>}
      {title && <h3 className="font-display text-xl font-semibold leading-snug tracking-tight">{title}</h3>}
      {description && <p className="text-sm leading-relaxed text-muted">{description}</p>}
      {children && <div className="grid min-w-0 gap-5">{children}</div>}
    </div>
  );
  const shell = cx("kit-card rise min-w-0 rounded-[var(--radius)] bg-surface p-1 text-left shadow-[0_18px_40px_-28px_rgb(0_0_0/0.25)]", SPAN[span], tall && children ? "md:row-span-2" : "self-start", className);
  return onClick
    ? <button type="button" onClick={onClick} className={cx(shell, "cursor-pointer transition duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 active:scale-[0.99]")}>{body}</button>
    : <article className={shell}>{body}</article>;
}

export type StudioProps = { picker?: ReactNode; visual: ReactNode; controls: ReactNode; stats?: ReactNode };

const PANEL = "kit-card rise min-w-0 rounded-[var(--radius)] bg-surface p-5 shadow-[0_18px_40px_-28px_rgb(0_0_0/0.25)] sm:p-7";

export function Studio({ picker, visual, controls, stats }: StudioProps) {
  return (
    <div className="grid min-w-0 gap-4">
      {picker && <div className="min-w-0">{picker}</div>}
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className={PANEL}>{visual}</section>
        <aside className={cx(PANEL, "grid gap-6")}>{controls}</aside>
      </div>
      {stats && <div className={cx(PANEL, "grid grid-cols-2 gap-6 md:grid-cols-4")}>{stats}</div>}
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-sm text-muted">{label}</p>
      <p className="font-display text-3xl font-bold tracking-tight">{value}</p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}
