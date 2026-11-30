// MAYA Kit dashboard blocks, adapted from Tremor (Apache-2.0) and shadcn/ui (MIT) patterns.
import type { ReactNode } from "react";
import { Badge, Button, cx, EmptyState, rupees, say } from "./ui";

export function StatCards({ stats }: { stats: { label: string; value: ReactNode; hint?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-2xl border border-line bg-surface p-4">
          <dt className="text-sm text-muted">{stat.label}</dt>
          <dd className="mt-1 text-2xl font-bold tabular-nums">{stat.value}</dd>
          {stat.hint && <dd className="text-xs text-muted">{stat.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function BarList({ data, format = String }: { data: { name: string; value: number }[]; format?: (value: number) => string }) {
  const max = Math.max(1, ...data.map((item) => item.value));
  return (
    <ul className="grid gap-1.5">
      {[...data].sort((a, b) => b.value - a.value).map((item) => (
        <li key={item.name} className="flex items-center gap-3">
          <div className="relative h-8 flex-1">
            <div className="absolute inset-y-0 left-0 rounded-md bg-brand/20" style={{ width: `${(Math.max(0, item.value) / max) * 100}%` }} />
            <span className="relative block truncate px-2 text-sm leading-8">{item.name}</span>
          </div>
          <span className="text-sm tabular-nums">{format(item.value)}</span>
        </li>
      ))}
    </ul>
  );
}

export type Column<Row> = { key: keyof Row & string; label: string; render?: (row: Row) => ReactNode; numeric?: boolean };

export function DataTable<Row extends { id: string }>({ columns, rows, empty = say("Nothing here yet", "अभी कुछ नहीं"), actions }: { columns: Column<Row>[]; rows: Row[]; empty?: string; actions?: (row: Row) => ReactNode }) {
  if (rows.length === 0) return <EmptyState title={empty} />;
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className="w-full text-sm">
        <thead className="border-b border-line text-left text-muted">
          <tr>
            {columns.map((column) => <th key={column.key} className={cx("px-4 py-3 font-medium", column.numeric && "text-right")}>{column.label}</th>)}
            {actions && <th className="px-4 py-3" />}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-line last:border-0">
              {columns.map((column) => <td key={column.key} className={cx("px-4 py-3", column.numeric && "text-right tabular-nums")}>{column.render ? column.render(row) : String(row[column.key] ?? "")}</td>)}
              {actions && <td className="px-4 py-3 text-right">{actions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type LedgerEntry = { id: string; name: string; amount: number; kind: "credit" | "payment"; note?: string };

export function Ledger({ entries }: { entries: LedgerEntry[] }) {
  const due = entries.reduce((sum, entry) => sum + (entry.kind === "credit" ? entry.amount : -entry.amount), 0);
  return (
    <div className="grid gap-3">
      <p className="flex items-baseline justify-between rounded-2xl bg-brand/10 px-4 py-3">
        <span className="text-sm font-medium">{say("Total due", "कुल बकाया")}</span>
        <strong data-testid="ledger-due" className="text-2xl tabular-nums">{rupees(due)}</strong>
      </p>
      <DataTable rows={entries} empty={say("No entries yet", "अभी कोई एंट्री नहीं")} columns={[
        { key: "name", label: say("Customer", "ग्राहक") },
        { key: "kind", label: say("Type", "प्रकार"), render: (entry) => <Badge tone={entry.kind === "credit" ? "danger" : "success"}>{entry.kind === "credit" ? say("Udhaar", "उधार") : say("Paid", "जमा")}</Badge> },
        { key: "amount", label: say("Amount", "रकम"), numeric: true, render: (entry) => rupees(entry.amount) },
      ]} />
    </div>
  );
}

export function BookingSlots({ slots, taken = [], selected, onPick }: { slots: string[]; taken?: string[]; selected?: string; onPick: (slot: string) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {slots.map((slot) => (
        <Button key={slot} variant={slot === selected ? "primary" : "outline"} aria-pressed={slot === selected} disabled={taken.includes(slot)} onClick={() => onPick(slot)}>
          {slot}
        </Button>
      ))}
    </div>
  );
}
