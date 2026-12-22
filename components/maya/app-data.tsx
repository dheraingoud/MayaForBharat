"use client";
// One page to run an app: how the live app is doing, and everything it has saved.
import { useAction, useMutation, useQuery } from "convex/react";
import { Download, ImagePlus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { uploadPhoto } from "@/kit/photos";
import { CONVEX_SITE } from "@/lib/convex-site";
import { parseValue, toCsv } from "@/lib/records";
import { AlertsButton } from "./alerts-button";
import { AppLive } from "./app-live";
import { AppMembers } from "./app-members";
import { useLanguage } from "./language";
import { Navigation } from "./navigation";

type Item = Record<string, string | number | boolean | null> & { id: string; createdAt: number };
const HIDDEN = new Set(["id", "createdAt", "memberName"]);
const PHOTO_FIELD = /^(image|photo|picture)$/i;
const INPUT = "min-w-0 rounded-full bg-canvas px-3 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent/50";

type Upload = (file: File) => Promise<string | void>;

const download = (name: string, text: string) => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  link.download = `${name}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
};

function PhotoField({ value, upload, onChange }: { value: string; upload: Upload; onChange: (url: string) => void }) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);

  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    const url = await upload(file);
    setBusy(false);
    if (url) onChange(url);
  };

  return (
    <label className={`inline-flex size-10 cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-canvas text-muted hover:text-accent focus-within:ring-2 focus-within:ring-accent/50 ${busy ? "animate-pulse" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {value ? <img src={value} alt="" className="size-full object-cover" /> : <ImagePlus className="size-4" />}
      <input type="file" accept="image/*" aria-label={t.data.photo} disabled={busy} className="sr-only" onChange={(event) => void pick(event.target.files?.[0])} />
    </label>
  );
}

function AddRow({ columns, onAdd, upload }: { columns: string[]; onAdd: (data: Record<string, unknown>) => Promise<unknown>; upload: Upload }) {
  const { t } = useLanguage();
  const [values, setValues] = useState<Record<string, string>>({});
  const fields = columns.length ? columns : ["title"];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const data = Object.fromEntries(Object.entries(values).filter(([, value]) => value.trim()).map(([key, value]) => [key, parseValue(value)]));
    if (Object.keys(data).length === 0) return;
    await onAdd(data);
    setValues({});
  };

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
      {fields.map((field) => PHOTO_FIELD.test(field) ? (
        <PhotoField key={field} value={values[field] ?? ""} upload={upload} onChange={(url) => setValues((current) => ({ ...current, [field]: url }))} />
      ) : (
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
  const privateKey = useAction(api.publish.privateKey);
  const [problem, setProblem] = useState("");

  const act = (work: Promise<unknown>) => {
    setProblem("");
    return work.catch((error: { data?: string; message: string }) => setProblem(error.data ?? error.message));
  };

  const upload: Upload = async (file) => {
    setProblem("");
    try {
      const key = data?.app.accessKey ?? (await privateKey({ appId }));
      return await uploadPhoto(file, { appId, key, endpoint: CONVEX_SITE });
    } catch (error) {
      setProblem((error as Error).message);
    }
  };

  return (
    <>
      <Navigation />
      <main className="mx-auto grid max-w-5xl gap-8 px-5 py-10">
        {!data && <div className="h-40 animate-pulse rounded-3xl bg-surface" />}
        {data && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-bold sm:text-3xl">{data.app.name}</h1>
            <div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-accent">
              {data.app.publishedVersion && <AlertsButton onError={setProblem} />}
              <Link href={`/build/${appId}`}>{t.apps.open}</Link>
            </div>
          </div>
        )}
        {problem && <p role="alert" className="text-sm text-accent">{problem}</p>}
        {data && <AppLive data={data} act={act} onError={setProblem} />}
        {data && <AppMembers appId={appId} act={act} />}
        {!!data?.collections.length && <h2 className="-mb-3 font-display text-xl font-semibold">{t.data.title}</h2>}
        {data?.collections.length === 0 && <p className="text-muted">{t.data.none}</p>}

        {data?.collections.map((collection) => {
          const items = collection.items as Item[];
          const people = collection.members !== undefined;
          const saved = [...new Set([...items.flatMap((item) => Object.keys(item)), ...collection.fields])].filter((key) => !HIDDEN.has(key));
          const columns = collection.publicRead && !saved.some((key) => PHOTO_FIELD.test(key)) ? [...(saved.length ? saved : ["name", "price"]), "image"] : saved;
          return (
            <section key={collection.name} className="grid gap-3 rounded-[2rem] bg-surface p-6 shadow-[0_18px_44px_-30px_rgb(0_0_0/0.35)]">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-lg font-semibold">{collection.name} <span className="text-sm font-normal text-muted">({items.length})</span></h3>
                {items.length > 0 && (
                  <button type="button" onClick={() => download(`${data.app.slug}-${collection.name}`, toCsv([...(people ? ["member"] : []), ...saved, "date"], items.map((item) => ({ ...item, member: item.memberName, date: new Date(item.createdAt).toLocaleString("en-IN") }))))}
                    className="flex items-center gap-1.5 rounded-full bg-canvas px-4 py-2 text-xs font-semibold hover:text-accent">
                    <Download className="size-3.5" />
                    {t.data.excel}
                  </button>
                )}
              </div>
              {items.length === 0 && <p className="text-sm text-muted">{t.data.empty}</p>}
              {items.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-muted">
                      <tr>
                        {people && <th className="px-2 py-2 font-medium">{t.members.one}</th>}
                        {columns.map((column) => <th key={column} className="px-2 py-2 font-medium">{column}</th>)}
                        <th className="px-2 py-2 font-medium">{t.data.when}</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item) => (
                        <tr key={item.id} className="odd:bg-canvas/60">
                          {people && <td className="px-2 py-1 font-medium">{item.memberName || t.members.owner}</td>}
                          {columns.map((column) => (
                            <td key={column} className="px-1 py-1">
                              {PHOTO_FIELD.test(column) ? (
                                <PhotoField value={String(item[column] ?? "")} upload={upload} onChange={(url) => void act(update({ recordId: item.id as Id<"records">, patch: { [column]: url } }))} />
                              ) : <input aria-label={column} defaultValue={String(item[column] ?? "")} className={`${INPUT} field-sizing-content w-full min-w-24 max-w-72 bg-transparent`}
                                onBlur={(event) => {
                                  if (event.target.value !== String(item[column] ?? "")) {
                                    void act(update({ recordId: item.id as Id<"records">, patch: { [column]: parseValue(event.target.value) } }));
                                  }
                                }} />}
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
              <AddRow columns={columns} upload={upload} onAdd={(record) => act(add({ appId, collection: collection.name, data: record }))} />
            </section>
          );
        })}
      </main>
    </>
  );
}
