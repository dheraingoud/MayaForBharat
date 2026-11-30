"use client";
// The owner's inbox and editor for everything a published app has saved.
import { useMutation, useQuery } from "convex/react";
import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { parseValue } from "@/lib/records";
import { useLanguage } from "./language";
import { Navigation } from "./navigation";

type Item = Record<string, string | number | boolean | null> & { id: string; createdAt: number };
const HIDDEN = new Set(["id", "createdAt"]);
const INPUT = "min-w-0 rounded-full bg-canvas px-3 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent/50";

function AddRow({ columns, onAdd }: { columns: string[]; onAdd: (data: Record<string, unknown>) => Promise<unknown> }) {
  const { t } = useLanguage();
  const [values, setValues] = useState<Record<string, string>>({});
  const fields = columns.length ? columns : ["name", "price"];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const data = Object.fromEntries(Object.entries(values).filter(([, value]) => value.trim()).map(([key, value]) => [key, parseValue(value)]));
    if (Object.keys(data).length === 0) return;
    await onAdd(data);
    setValues({});
  };

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
      {fields.map((field) => (
        <label key={field} className="grid gap-1 text-xs text-muted">
          {field}
          <input value={values[field] ?? ""} onChange={(event) => setValues({ ...values, [field]: event.target.value })} className={INPUT} />
        </label>
      ))}
      <button type="submit" className="flex items-center gap-1 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white">
        <Plus className="size-3.5" />
        {t.data.add}
      </button>
    </form>
  );
}

export function AppData({ appId }: { appId: Id<"apps"> }) {
  const { t } = useLanguage();
  const data = useQuery(api.publish.data, { appId });
  const add = useMutation(api.records.add);
  const update = useMutation(api.records.update);
  const remove = useMutation(api.records.remove);
  const [problem, setProblem] = useState("");

  const act = (work: Promise<unknown>) => {
    setProblem("");
    return work.catch((error: { data?: string; message: string }) => setProblem(error.data ?? error.message));
  };

  return (
    <>
      <Navigation />
      <main className="mx-auto grid max-w-5xl gap-8 px-5 py-10">
        {!data && <div className="h-40 animate-pulse rounded-3xl bg-surface" />}
        {data && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-bold sm:text-3xl">{data.app.name}</h1>
            <div className="flex gap-4 text-sm font-semibold text-accent">
              <Link href={`/build/${appId}`}>{t.apps.open}</Link>
              {data.app.publishedVersion && <a href={`/p/${data.app.slug}`} target="_blank" rel="noreferrer">{t.publish.open}</a>}
            </div>
          </div>
        )}
        {problem && <p role="alert" className="text-sm text-accent">{problem}</p>}
        {data?.collections.length === 0 && <p className="text-muted">{t.data.none}</p>}

        {data?.collections.map((collection) => {
          const items = collection.items as Item[];
          const columns = [...new Set(items.flatMap((item) => Object.keys(item)))].filter((key) => !HIDDEN.has(key));
          return (
            <section key={collection.name} className="grid gap-3 rounded-[2rem] bg-surface p-6 shadow-[0_18px_44px_-30px_rgb(0_0_0/0.35)]">
              <h2 className="font-display text-lg font-semibold">{collection.name} <span className="text-sm font-normal text-muted">({items.length})</span></h2>
              {items.length === 0 && <p className="text-sm text-muted">{t.data.empty}</p>}
              {items.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-muted">
                      <tr>
                        {columns.map((column) => <th key={column} className="px-2 py-2 font-medium">{column}</th>)}
                        <th className="px-2 py-2 font-medium">{t.data.when}</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item) => (
                        <tr key={item.id} className="odd:bg-canvas/60">
                          {columns.map((column) => (
                            <td key={column} className="px-1 py-1">
                              <input aria-label={column} defaultValue={String(item[column] ?? "")} className={`${INPUT} w-full bg-transparent`}
                                onBlur={(event) => {
                                  if (event.target.value !== String(item[column] ?? "")) {
                                    void act(update({ recordId: item.id as Id<"records">, patch: { [column]: parseValue(event.target.value) } }));
                                  }
                                }} />
                            </td>
                          ))}
                          <td className="whitespace-nowrap px-2 text-xs text-muted">{new Date(item.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</td>
                          <td>
                            <button type="button" aria-label={t.apps.remove} className="p-2 text-faint hover:text-accent"
                              onClick={() => confirm(t.data.confirm) && void act(remove({ recordId: item.id as Id<"records"> }))}>
                              <Trash2 className="size-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <AddRow columns={columns} onAdd={(record) => act(add({ appId, collection: collection.name, data: record }))} />
            </section>
          );
        })}
      </main>
    </>
  );
}
