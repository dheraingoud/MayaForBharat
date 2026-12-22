// MAYA Kit primitives, adapted from shadcn/ui (MIT) without Radix.
import { clsx as cx, type ClassValue } from "clsx";
import { cloneElement, isValidElement, useEffect, useId, useRef, useState, type ComponentProps, type ReactElement, type ReactNode } from "react";

export { cx, type ClassValue };

export const say = (english: string, hindi: string) => (typeof document !== "undefined" && document.documentElement.lang === "hi" ? hindi : english);

export const rupees = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(amount);

const BUTTON = {
  primary: "bg-brand text-brand-ink hover:opacity-90",
  outline: "bg-brand-soft text-brand hover:opacity-80",
  ghost: "hover:bg-bg",
  danger: "bg-red-600 text-white hover:opacity-90",
};
const SIZE = { sm: "h-8 px-3 text-sm", md: "h-10 px-4 text-sm", lg: "h-12 px-6 text-base" };

export function Button({ variant = "primary", size = "md", className, type = "button", icon, asChild, children, ...props }: ComponentProps<"button"> & { asChild?: boolean; variant?: keyof typeof BUTTON | (string & {}); size?: keyof typeof SIZE; icon?: ReactNode }) {
  const look = cx("inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium transition focus-visible:ring-3 focus-visible:ring-brand/40 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50", BUTTON[variant as keyof typeof BUTTON] ?? BUTTON.ghost, SIZE[size], className);
  if (asChild && isValidElement(children)) return cloneElement(children as ReactElement<{ className?: string }>, { className: look });
  return <button type={type} className={look} {...props}>{icon}{children}</button>;
}

export function Card({ title, description, className, children }: { title?: ReactNode; description?: ReactNode; className?: string; children?: ReactNode }) {
  return (
    <div className={cx("kit-card rounded-[var(--radius)] bg-surface p-6 shadow-[0_18px_44px_-30px_rgb(0_0_0/0.35)]", className)}>
      {title && <h3 className="font-semibold leading-tight">{title}</h3>}
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      {children && <div className={cx("grid min-w-0 gap-5", Boolean(title || description) && "mt-4")}>{children}</div>}
    </div>
  );
}

const CONTROL = "w-full rounded-2xl bg-bg px-4 text-base outline-none focus-visible:ring-3 focus-visible:ring-brand/40";

type Labelled = { label: string; error?: string };

function Field({ id, label, error, children }: Labelled & { id: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {children}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function Input({ label, error, className, ...props }: ComponentProps<"input"> & Labelled) {
  const id = useId();
  return (
    <Field id={id} label={label} error={error}>
      <input id={id} aria-invalid={!!error} className={cx(CONTROL, "h-10", className)} {...props} />
    </Field>
  );
}

export function Textarea({ label, error, className, ...props }: ComponentProps<"textarea"> & Labelled) {
  const id = useId();
  return (
    <Field id={id} label={label} error={error}>
      <textarea id={id} aria-invalid={!!error} rows={3} className={cx(CONTROL, "py-2", className)} {...props} />
    </Field>
  );
}

export function Select({ label, error, options, className, ...props }: ComponentProps<"select"> & Labelled & { options: string[] }) {
  const id = useId();
  return (
    <Field id={id} label={label} error={error}>
      <select id={id} className={cx(CONTROL, "h-10", className)} {...props}>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </Field>
  );
}

const TONE = { neutral: "bg-bg text-muted", brand: "bg-brand/10 text-brand", success: "bg-green-100 text-green-800", danger: "bg-red-100 text-red-800" };

export function Badge({ tone = "neutral", className, children }: { tone?: keyof typeof TONE | (string & {}); className?: string; children: ReactNode }) {
  return <span className={cx("inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-medium", TONE[tone as keyof typeof TONE] ?? TONE.neutral, className)}>{children}</span>;
}

export function Dialog({ open, onClose, title, side = false, children }: { open: boolean; onClose: () => void; title: string; side?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open === open) return;
    if (open) dialog.showModal?.();
    else dialog.close?.();
  }, [open]);

  if (!open) return null;
  return (
    <dialog ref={ref} open={typeof HTMLDialogElement.prototype.showModal !== "function" || undefined} onClose={onClose} aria-label={title}
      className={cx("border border-line bg-surface p-5 text-ink shadow-xl backdrop:bg-black/40", side ? "my-0 mr-0 ml-auto h-dvh max-h-dvh w-full max-w-sm" : "m-auto w-[92%] max-w-md rounded-2xl")}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Button variant="ghost" size="sm" onClick={onClose} aria-label={say("Close", "बंद करें")}>✕</Button>
      </div>
      {children}
    </dialog>
  );
}

export function Tabs({ tabs }: { tabs: { label: string; content: ReactNode }[] }) {
  const [active, setActive] = useState(0);
  return (
    <div>
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((tab, index) => (
          <button key={tab.label} type="button" role="tab" aria-selected={index === active} onClick={() => setActive(index)}
            className={cx("shrink-0 border-b-2 px-4 py-2 text-sm font-medium", index === active ? "border-brand text-brand" : "border-transparent text-muted")}>
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="pt-4">{tabs[active]?.content}</div>
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div data-empty="" className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line px-6 py-12 text-center">
      <h3 className="font-semibold">{title}</h3>
      {description && <p className="max-w-sm text-sm text-muted">{description}</p>}
      {action}
    </div>
  );
}
