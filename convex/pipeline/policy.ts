// Rules the type checker cannot see: sandbox limits and the data collections an app may use.
import type { Files } from "./workspace";

type Collection = { name: string; publicCreate: boolean };

const BANNED: [RegExp, string][] = [
  [/\b(localStorage|sessionStorage|indexedDB)\b|document\.cookie/, "browser storage does not work here; save with useCollection"],
  [/\bfetch\s*\(|\b(XMLHttpRequest|WebSocket|EventSource)\b/, "network calls are not allowed; save with useCollection"],
  [/\b(window|document|globalThis)\.location\b|\blocation\.href\b|\bdocument\.URL\b/, "never read or set the page address, it can hold a private key; use Link or an <a> with a fixed href"],
  [/type=\{?["']password["']/, "password fields are not allowed"],
];
const COLLECTION_CALL = /\buseCollection\b[^("'`;]*\(\s*["'`]([^"'`]*)["'`]/g;
const RECORD_BOOK = /<RecordBook\b[^>]*?\bcollection=[{]?["'`]([\w-]+)["'`]/g;
const RECORD_BOOK_CONSTANT = /<RecordBook\b[^>]*?\bcollection=[{]([A-Za-z_]\w*)[}]/g;
const TOP_LEVEL_HOOK = /^(?:export\s+)?(?:(?:const|let|var)\s+[^=\n]+=\s*)?(use[A-Z]\w*)\s*(?:<[^>\n]*>)?\(/gm;
const NAME = /^[a-z][a-z0-9_-]{0,39}$/;
const TEXT_CONSTANT = /\bconst\s+([A-Za-z_]\w*)(?:\s*:\s*string)?\s*=\s*["'`]([\w-]+)["'`]/g;
const COLLECTION_BY_CONSTANT = /\buseCollection\b[^("'`;]*\(\s*([A-Za-z_]\w*)/g;

export function usedCollections(files: Files): string[] {
  const code = Object.values(files).join(String.fromCharCode(10));
  const constants = new Map([...code.matchAll(TEXT_CONSTANT)].map((match) => [match[1], match[2]]));
  const names = [
    ...[...code.matchAll(COLLECTION_CALL)].map((match) => match[1]),
    ...[...code.matchAll(RECORD_BOOK)].map((match) => match[1]),
    ...[...code.matchAll(COLLECTION_BY_CONSTANT), ...code.matchAll(RECORD_BOOK_CONSTANT)].map((match) => constants.get(match[1]) ?? ""),
  ];
  return [...new Set(names)].filter((name) => NAME.test(name));
}

export function policy(files: Files, planned: Collection[] | null): string[] {
  const errors = Object.entries(files).flatMap(([path, code]) => [
    ...[...code.matchAll(TOP_LEVEL_HOOK)].map((match) => `${path}: ${match[1]} is called outside a component, so the app cannot open. Move it inside the component`),
    ...BANNED.filter(([pattern]) => pattern.test(code)).map(([, message]) => `${path}: ${message}`),
    ...[...code.matchAll(COLLECTION_CALL)]
      .filter((match) => !NAME.test(match[1]))
      .map((match) => `${path}: collection name "${match[1]}" must be a fixed lowercase word`),
  ]);
  if (!planned) return errors;
  const used = usedCollections(files);
  const code = Object.values(files).join(String.fromCharCode(10));
  const named = (name: string) => /\b(useCollection|RecordBook)\b/.test(code) && new RegExp(`["'\`]${name}["'\`]`).test(code);
  return [
    ...errors,
    ...planned
      .filter((collection) => collection.publicCreate && !used.includes(collection.name) && !named(collection.name))
      .map((collection) => `Collection "${collection.name}" is never used. Customers must be able to add to it`),
  ];
}
