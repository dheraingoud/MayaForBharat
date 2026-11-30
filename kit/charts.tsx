// MAYA Kit charts in plain SVG: lines, scatter points, shaded class regions and bars.
import { useEffect, useId, useState, type PointerEvent } from "react";

export type Point = { x: number; y: number; group?: number };
export type Series = { name: string; type?: "line" | "scatter"; data: Point[] };
export type PlotProps = { series: Series[]; xLabel?: string; yLabel?: string; region?: (x: number, y: number) => number; domain?: { x: [number, number]; y: [number, number] } };

const WIDTH = 640;
const HEIGHT = 400;
const PAD = { top: 12, right: 16, bottom: 44, left: 68 };
const CELLS = 36;
const MAX_SERIES = 6;
const color = (index: number) => `var(--chart-${(index % 4) + 1})`;
const plain = (value: number) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value);
const short = (value: number) => {
  if (Math.abs(value) >= 1e7) return `${plain(value / 1e7)}Cr`;
  return Math.abs(value) >= 1e5 ? `${plain(value / 1e5)}L` : plain(value);
};

function extent(values: number[]): [number, number] {
  const finite = values.filter(Number.isFinite);
  if (!finite.length) return [0, 1];
  const low = Math.min(...finite);
  const high = Math.max(...finite);
  return low === high ? [low - 1, high + 1] : [low, high];
}

const ticks = ([low, high]: [number, number]) => Array.from({ length: 5 }, (_, i) => low + ((high - low) * i) / 4);
const finite = (point: Point) => Number.isFinite(point.x) && Number.isFinite(point.y);

export function Plot({ series, xLabel, yLabel, region, domain }: PlotProps) {
  const [hover, setHover] = useState<{ name: string; point: Point; index: number } | null>(null);
  const clip = useId();
  const points = series.flatMap((entry) => entry.data.filter(finite));
  const undrawable = points.length === 0 ? series.filter((entry) => entry.data.length > 0).map((entry) => entry.name).join(", ") : "";

  useEffect(() => {
    if (undrawable) console.error(`Chart "${undrawable}" has no drawable points: its values are NaN or Infinity. Fix the maths that produces them`);
  }, [undrawable]);

  useEffect(() => {
    if (series.length > MAX_SERIES) console.warn(`Chart has ${series.length} series. Put all points of one class into one series, at most ${MAX_SERIES} series`);
  }, [series.length]);
  const x = domain?.x ?? extent(points.map((point) => point.x));
  const y = domain?.y ?? extent(points.map((point) => point.y));
  const sx = (value: number) => PAD.left + ((value - x[0]) / (x[1] - x[0])) * (WIDTH - PAD.left - PAD.right);
  const sy = (value: number) => HEIGHT - PAD.bottom - ((value - y[0]) / (y[1] - y[0])) * (HEIGHT - PAD.top - PAD.bottom);
  const cell = { w: (WIDTH - PAD.left - PAD.right) / CELLS, h: (HEIGHT - PAD.top - PAD.bottom) / CELLS };

  const find = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = { x: ((event.clientX - box.left) / box.width) * WIDTH, y: ((event.clientY - box.top) / box.height) * HEIGHT };
    const near = series
      .flatMap((entry, index) => entry.data.filter(finite).map((point) => ({ name: entry.name, point, index, distance: Math.hypot(sx(point.x) - at.x, sy(point.y) - at.y) })))
      .sort((a, b) => a.distance - b.distance)[0];
    setHover(near && near.distance < 40 ? near : null);
  };

  return (
    <figure className="grid min-w-0 gap-3">
      {series.length > 1 && series.length <= MAX_SERIES && (
        <figcaption className="flex flex-wrap gap-4 text-sm">
          {series.map((entry, index) => (
            <span key={entry.name} className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: color(index) }} />{entry.name}</span>
          ))}
        </figcaption>
      )}
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`${yLabel ?? "Value"} against ${xLabel ?? "input"}: ${series.map((entry) => entry.name).join(", ")}`} className="w-full touch-pan-y text-xs" onPointerMove={find} onPointerDown={find} onPointerLeave={() => setHover(null)}>
        {region && Array.from({ length: CELLS * CELLS }, (_, i) => {
          const column = i % CELLS;
          const row = Math.floor(i / CELLS);
          const group = region(x[0] + ((column + 0.5) / CELLS) * (x[1] - x[0]), y[1] - ((row + 0.5) / CELLS) * (y[1] - y[0]));
          return <rect key={i} x={PAD.left + column * cell.w} y={PAD.top + row * cell.h} width={cell.w + 0.5} height={cell.h + 0.5} fill={color(group)} opacity={0.14} />;
        })}
        {ticks(y).map((tick) => (
          <g key={tick}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={sy(tick)} y2={sy(tick)} stroke="var(--line)" />
            <text x={PAD.left - 8} y={sy(tick) + 4} textAnchor="end" fill="var(--muted)">{short(tick)}</text>
          </g>
        ))}
        {ticks(x).map((tick) => <text key={tick} x={sx(tick)} y={HEIGHT - PAD.bottom + 18} textAnchor="middle" fill="var(--muted)">{short(tick)}</text>)}
        {xLabel && <text x={(WIDTH + PAD.left - PAD.right) / 2} y={HEIGHT - 6} textAnchor="middle" fill="var(--muted)">{xLabel}</text>}
        {yLabel && <text transform={`translate(11 ${(HEIGHT - PAD.bottom) / 2}) rotate(-90)`} textAnchor="middle" fill="var(--muted)">{yLabel}</text>}
        <clipPath id={clip}><rect x={PAD.left - 6} y={PAD.top - 6} width={WIDTH - PAD.left - PAD.right + 12} height={HEIGHT - PAD.top - PAD.bottom + 12} /></clipPath>
        <g clipPath={`url(#${clip})`}>
          {series.map((entry, index) => entry.type === "scatter"
            ? entry.data.filter(finite).map((point, i) => <circle key={`${entry.name}-${i}`} cx={sx(point.x)} cy={sy(point.y)} r={5} fill={color(point.group ?? index)} stroke="var(--surface)" strokeWidth={2} />)
            : <polyline key={entry.name} fill="none" stroke={color(index)} strokeWidth={2.5} strokeLinejoin="round" points={entry.data.filter(finite).map((point) => `${sx(point.x)},${sy(point.y)}`).join(" ")} />)}
        </g>
        {hover && <circle cx={sx(hover.point.x)} cy={sy(hover.point.y)} r={7} fill="none" stroke={color(hover.index)} strokeWidth={3} pointerEvents="none" />}
      </svg>
      <p aria-live="polite" className="min-h-5 text-sm tabular-nums text-muted">{hover ? `${hover.name}: ${xLabel ?? "x"} ${short(hover.point.x)}, ${yLabel ?? "y"} ${short(hover.point.y)}` : ""}</p>
    </figure>
  );
}

export function BarChart({ data, format = short }: { data: { name: string; value: number }[]; format?: (value: number) => string }) {
  const max = Math.max(1e-9, ...data.map((item) => Math.abs(item.value)));
  return (
    <ul className="flex h-56 min-w-0 items-stretch gap-2">
      {data.map((item) => (
        <li key={item.name} title={`${item.name}: ${format(item.value)}`} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1">
          <span className="text-xs font-semibold tabular-nums">{format(item.value)}</span>
          <span className="w-full max-w-12 rounded-t-md transition-[height] duration-500" style={{ height: `${(Math.abs(item.value) / max) * 75}%`, background: color(0) }} />
          <span className="w-full truncate text-center text-xs text-muted">{item.name}</span>
        </li>
      ))}
    </ul>
  );
}
