// MAYA Kit interactive controls: sliders, segmented choices and photo upload.
import { useId, useState } from "react";
import { photoTarget } from "./data";
import { uploadPhoto } from "./photos";
import { cx, say } from "./ui";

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

export function PhotoInput({ label, value, onChange }: { label: string; value?: string; onChange: (url: string) => void }) {
  const id = useId();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const target = photoTarget();
  if (target && !target.key) return null;

  const pick = async (file?: File) => {
    if (!file) return;
    setState("busy");
    try {
      onChange(await uploadPhoto(file, target));
      setState("idle");
    } catch {
      setState("failed");
    }
  };

  return (
    <div className="grid gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      <label htmlFor={id} className="flex min-h-20 cursor-pointer items-center gap-3 rounded-2xl bg-bg p-3 text-muted transition focus-within:ring-3 focus-within:ring-brand/40 hover:text-ink">
        {value && <img src={value} alt="" className="size-14 rounded-xl object-cover" />}
        <span>{state === "busy" ? say("Uploading…", "Upload हो रहा है…") : value ? say("Change photo", "Photo बदलें") : say("Choose a photo", "Photo चुनें")}</span>
        <input id={id} type="file" accept="image/*" disabled={state === "busy"} onChange={(event) => void pick(event.target.files?.[0])} className="sr-only" />
      </label>
      {state === "failed" && <p role="alert" className="text-red-600">{say("This photo could not be uploaded. Try another one.", "यह photo upload नहीं हुई। दूसरी चुनें।")}</p>}
    </div>
  );
}
