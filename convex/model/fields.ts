// Reads from an app's code which fields each saved list has, so an empty list still gets the right form.
const escaped = (name: string) => name.replace(/[^\w-]/g, "");

const keys = (shape: string) => [...shape.matchAll(/(?:^|[;,{\n])\s*([A-Za-z]\w*)\??\s*:/g)].map((match) => match[1]);

const bookFields = (code: string, name: string) => {
  const table = new RegExp(`<RecordBook\\b(?=[^>]*collection=[{]?["'\`]${name}["'\`])[^>]*?fields=[{](\\w+)[}]`).exec(code)?.[1];
  const rows = table && new RegExp(`const ${table}\\b[^=]*=\\s*\\[([^]*?)\\n\\]`).exec(code)?.[1];
  return rows ? [...rows.matchAll(/\bname:\s*["'`](\w+)["'`]/g)].map((match) => match[1]) : [];
};

export function fieldsOf(files: Record<string, string>, list: string): string[] {
  const name = escaped(list);
  const pages = Object.values(files);
  const booked = pages.map((page) => bookFields(page, name)).find((found) => found.length);
  if (booked) return booked;
  for (const page of pages) {
    const shape = new RegExp(`useCollection<(?:[{]([^}]*)[}]|(\\w+))>\\(\\s*["'\`]${name}["'\`]`).exec(page);
    if (!shape) continue;
    const typed = new RegExp(`(?:type|interface) ${shape[2]}\\b[^{;]*[{]([^}]*)[}]`);
    const found = keys(shape[1] ?? [page, ...pages].map((code) => typed.exec(code)?.[1]).find(Boolean) ?? "");
    if (found.length) return found.filter((key) => key !== "id" && key !== "createdAt").slice(0, 12);
  }
  return [];
}
