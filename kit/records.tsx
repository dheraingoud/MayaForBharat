// MAYA Kit record keeping: one block that adds, finds, edits and deletes saved entries.
import { useState, type FormEvent } from "react";
import { PhotoInput } from "./controls";
import { useCollection, type Item } from "./data";
import { Button, cx, Dialog, EmptyState, Input, rupees, say, Select, Textarea } from "./ui";

export type RecordField = { name: string; label: string; type?: "text" | "long" | "number" | "money" | "date" | "choice" | "photo" | "yesno"; options?: string[]; required?: boolean };
type Value = string | number | boolean | null;
type Entry = Item<Record<string, Value>>;

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
const isNumber = (field: RecordField) => field.type === "number" || field.type === "money";

const blank = (field: RecordField): Value => (field.type === "yesno" ? false : field.type === "date" ? today() : field.type === "choice" ? (field.options?.[0] ?? "") : "");

function show(field: RecordField, value: Value) {
  if (value === null || value === undefined || value === "") return "";
  if (field.type === "money") return rupees(Number(value));
  if (field.type === "date") return new Date(String(value)).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  return String(value);
}

function RecordForm({ fields, entry, onSave }: { fields: RecordField[]; entry?: Entry; onSave: (data: Record<string, Value>) => Promise<unknown> }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((field) => [field.name, entry?.[field.name] ?? blank(field)])) as Record<string, Value>);
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setProblem("");
    try {
      await onSave(Object.fromEntries(fields.map((field) => [field.name, isNumber(field) && values[field.name] !== "" ? Number(values[field.name]) : values[field.name]])));
    } catch (error) {
      setProblem((error as Error).message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      {fields.map((field) => {
        const value = values[field.name];
        const set = (next: Value) => setValues((current) => ({ ...current, [field.name]: next }));
        const common = { label: field.label, required: field.required, value: String(value ?? "") };
        if (field.type === "photo") return <PhotoInput key={field.name} label={field.label} value={String(value ?? "")} onChange={set} />;
        if (field.type === "choice") return <Select key={field.name} {...common} options={field.options ?? []} onChange={(event) => set(event.target.value)} />;
        if (field.type === "long") return <Textarea key={field.name} {...common} maxLength={2000} onChange={(event) => set(event.target.value)} />;
        if (field.type === "yesno") {
          return (
            <label key={field.name} className="flex items-center gap-3 text-sm font-medium">
              <input type="checkbox" checked={value === true} onChange={(event) => set(event.target.checked)} className="size-5 accent-brand" />
              {field.label}
            </label>
          );
        }
        const type = field.type === "date" ? "date" : isNumber(field) ? "number" : "text";
        return <Input key={field.name} {...common} type={type} step={isNumber(field) ? "any" : undefined} maxLength={500} onChange={(event) => set(event.target.value)} />;
      })}
      {problem && <p role="alert" className="text-sm text-red-600">{problem}</p>}
      <Button type="submit" disabled={saving}>{say("Save", "Save करें")}</Button>
    </form>
  );
}

export function RecordBook({ collection, fields, title, addLabel = say("Add", "जोड़ें"), filterBy, empty = say("Nothing here yet", "अभी कुछ नहीं") }: { collection: string; fields: RecordField[]; title?: string; addLabel?: string; filterBy?: string; empty?: string }) {
  const { items, loading, error, canEdit, add, update, remove } = useCollection<Record<string, Value>>(collection);
  const [editing, setEditing] = useState<Entry | "new" | null>(null);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState("");

  const photo = fields.find((field) => field.type === "photo");
  const money = fields.find((field) => field.type === "money");
  const ticks = fields.filter((field) => field.type === "yesno");
  const texts = fields.filter((field) => ![photo, money, ...ticks].includes(field));
  const [heading, ...details] = texts;
  const editable = (item: Entry) => canEdit && item.mine !== false;
  const order = fields.find((field) => field.type === "date")?.name ?? "createdAt";
  const choices = fields.find((field) => field.name === filterBy)?.options ?? [];
  const shown = items
    .filter((item) => (!picked || item[filterBy!] === picked) && texts.some((field) => show(field, item[field.name]).toLowerCase().includes(query.trim().toLowerCase())))
    .sort((a, b) => (a[order] === b[order] ? b.createdAt - a.createdAt : String(b[order]).localeCompare(String(a[order]), undefined, { numeric: true })));

  const save = async (data: Record<string, Value>) => {
    if (editing === "new") await add(data);
    else await update(editing!.id, data);
    setEditing(null);
  };

  return (
    <section className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {title && <h2 className="font-display text-2xl font-semibold tracking-tight">{title}</h2>}
        {canEdit && <Button onClick={() => setEditing("new")} className="ml-auto">{addLabel}</Button>}
      </div>
      {items.length > 1 && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-48 flex-1"><Input label={say("Search", "खोजें")} type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
          {choices.length > 1 && (
            <div className="flex flex-wrap gap-1">
              {["", ...choices].map((choice) => <Button key={choice} size="sm" variant={picked === choice ? "primary" : "outline"} aria-pressed={picked === choice} onClick={() => setPicked(choice)}>{choice || say("All", "सभी")}</Button>)}
            </div>
          )}
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {loading && <div className="h-24 animate-pulse rounded-2xl bg-surface" />}
      {!loading && shown.length === 0 && <EmptyState title={empty} />}
      {shown.length > 0 && (
        <ul className="divide-y divide-line rounded-[var(--radius)] bg-surface px-5">
          {shown.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
              {ticks.map((field) => (
                <input key={field.name} type="checkbox" aria-label={`${field.label}: ${heading ? show(heading, item[heading.name]) : ""}`} checked={item[field.name] === true} disabled={!editable(item)} onChange={(event) => void update(item.id, { [field.name]: event.target.checked })} className="size-5 shrink-0 accent-brand" />
              ))}
              {photo && !!item[photo.name] && <img src={String(item[photo.name])} alt="" className="size-12 shrink-0 rounded-xl object-cover" />}
              <div className="min-w-32 flex-1">
                {heading && <p className={cx("font-medium break-words", ticks.length > 0 && ticks.every((field) => item[field.name] === true) && "text-muted line-through")}>{show(heading, item[heading.name])}</p>}
                <p className="text-sm break-words text-muted">{[item.memberName, ...details.map((field) => show(field, item[field.name]))].filter(Boolean).join(" · ")}</p>
              </div>
              {money && <strong className="tabular-nums">{show(money, item[money.name])}</strong>}
              {editable(item) && (
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setEditing(item)}>{say("Edit", "बदलें")}</Button>
                  <Button size="sm" variant="ghost" onClick={() => confirm(say("Delete this entry?", "यह entry हटाएं?")) && void remove(item.id)}>{say("Delete", "हटाएं")}</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? addLabel : say("Edit", "बदलें")}>
        <RecordForm fields={fields} entry={editing === "new" || !editing ? undefined : editing} onSave={save} />
      </Dialog>
    </section>
  );
}
