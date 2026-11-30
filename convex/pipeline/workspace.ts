// In-memory copy of the files a model may write, with the rules its tools obey.
import { OWNED } from "../../lib/scaffold/compose";

export type Files = Record<string, string>;
export type Outcome = { ok: true } | { ok: false; error: string };
export type Edit = { old: string; new: string };

const MAX_CHARS = 40_000;
const MAX_FILES = 30;

const fail = (error: string): Outcome => ({ ok: false, error });

export function createWorkspace(initial: Files = {}) {
  const files = new Map(Object.entries(initial));

  const write = (path: string, content: string): Outcome => {
    if (!OWNED.test(path)) return fail(`You may only write src/app.config.tsx, src/pages/*.tsx and src/components/*.tsx, not ${path}`);
    if (content.length > MAX_CHARS) return fail("File is too large. Split it into components");
    if (!files.has(path) && files.size >= MAX_FILES) return fail("Too many files. Reuse existing ones");
    files.set(path, content);
    return { ok: true };
  };

  return {
    write,
    edit(path: string, edits: Edit[]): Outcome {
      let content = files.get(path);
      if (content === undefined) return fail(`${path} does not exist. Use write_file`);
      for (const edit of edits) {
        const matches = edit.old ? content.split(edit.old).length - 1 : 0;
        if (matches !== 1) return fail(`"old" matched ${matches} times; it must match exactly once: ${edit.old.slice(0, 80)}`);
        content = content.replace(edit.old, () => edit.new);
      }
      return write(path, content);
    },
    read: (path: string) => files.get(path),
    list: () => [...files.keys()].sort(),
    files: (): Files => Object.fromEntries(files),
  };
}

export type Workspace = ReturnType<typeof createWorkspace>;
