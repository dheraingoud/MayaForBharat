// MAYA Kit interactive controls: sliders and segmented choices.
import { useId } from "react";
import { cx } from "./ui";

export type SliderProps = { label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; format?: (value: number) => string };

export function Slider({ label, value, min, max, step = 1, onChange, format = String }: SliderProps) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <label htmlFor={id} className="font-medium">{label}</label>
        <span aria-hidden className="rounded-md bg-brand-soft px-2 py-0.5 font-semibold tabular-nums text-brand">{format(value)}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} className="h-6 w-full cursor-pointer accent-brand" />
    </div>
  );
}

export function Segmented<Option extends string>({ label, options, value, onChange }: { label: string; options: readonly string[]; value: Option; onChange: (value: Option) => void }) {
  if (options.length < 2) return null;
  return (
    <div role="radiogroup" aria-label={label} className="flex w-full flex-wrap gap-1 rounded-2xl border border-line bg-bg p-1 sm:w-fit">
      {options.map((option) => (
        <button key={option} type="button" role="radio" aria-checked={option === value} onClick={() => onChange(option as Option)}
          className={cx("min-h-10 flex-1 rounded-xl px-4 text-sm font-medium whitespace-nowrap transition active:scale-[0.97] sm:flex-none", option === value ? "bg-brand text-brand-ink shadow-sm" : "text-muted hover:text-ink")}>
          {option}
        </button>
      ))}
    </div>
  );
}
