// Repairs imports: wrong sources, wrong relative paths and names a file uses but forgot to declare.
import scaffold from "../../lib/scaffold/files.json";
import type { Files } from "./workspace";

const KIT = [...(scaffold.api as string).matchAll(/^export (?:function|const) ([A-Za-z]+)/gm)].map((match) => match[1]);
const KIT_TYPES = [...(scaffold.api as string).matchAll(/^export type ([A-Za-z]+)/gm)].map((match) => match[1]);
const REACT = ["useState", "useEffect", "useMemo", "useCallback", "useRef", "useId"];

const used = (code: string, name: string) => new RegExp(`<${name}[\\s/>]|(?<![.\\w])${name}\\s*[(<]`).test(code);
const known = (code: string, name: string) =>
  new RegExp(`import[^;]*?\\b${name}\\b[^;]*?from|(function|const|let|class|type|interface)\\s+${name}\\b|[{\\[,]\\s*${name}\\s*[,\\]}]\\s*=`).test(code);

const FIELD_WITH_EVENT = /(<(?:Input|Textarea|Select)\b(?:[^>]|=>)*?\bonChange=[{])(set[A-Z]\w*)[}]/g;

function dropMisplaced(code: string) {
  const named = code.replace(/import ([A-Z]\w*) from ["']@maya[/]kit["']/g, 'import { $1 } from "@maya/kit"');
  return named.replace(/import [{]([^}]*)[}] from ["'](react|react-router|@maya[/]kit)["'];?/g, (statement, list: string, from: string) => {
    const names = list.split(",").map((name) => name.trim()).filter(Boolean);
    const right = names.filter((name) => !(from === "@maya/kit" ? REACT : from === "react" ? KIT : [...KIT, ...REACT]).includes(name));
    if (right.length === names.length) return statement;
    return right.length ? `import { ${right.join(", ")} } from "${from}";` : "";
  });
}

const folder = (path: string) => path.split("/").slice(0, -1);

function relink(code: string, path: string, files: Files) {
  return code.replace(/from ["']([.]{1,2}[/][^"']+)["']/g, (statement, target: string) => {
    const wanted = new URL(target, `file:///${path}`).pathname.slice(1);
    const exists = (file: string) => [file, `${file}.tsx`, `${file}.ts`].some((name) => name in files);
    if (exists(wanted)) return statement;
    const matches = Object.keys(files).filter((file) => file !== path && file.replace(/[.]tsx?$/, "").split("/").at(-1) === wanted.replace(/[.]tsx?$/, "").split("/").at(-1));
    if (matches.length !== 1) return statement;
    const [from, to] = [folder(path), matches[0].replace(/[.]tsx?$/, "").split("/")];
    let shared = 0;
    while (shared < from.length && from[shared] === to[shared]) shared++;
    const up = "../".repeat(from.length - shared) || "./";
    return `from "${up}${to.slice(shared).join("/")}"`;
  });
}

const SHARED = "src/components/shared.ts";

export function addImports(files: Files, icons: string[]): Files {
  const shared = [...(files[SHARED] ?? "").matchAll(/^export (?:const|function|type|interface) ([A-Za-z_]\w*)/gm)].map((match) => match[1]);
  return Object.fromEntries(Object.entries(files).map(([path, code]) => {
    if (!path.endsWith(".tsx")) return [path, code];
    code = relink(dropMisplaced(code), path, files).replace(FIELD_WITH_EVENT, "$1(event) => $2(event.target.value)}");
    code = code.replace(/(useCollection\(\s*["'][\w-]+["'])\s*,\s*\[\]\s*\)/g, "$1)");
    const missing = (names: string[], taken: string[] = []) => names.filter((name) => !taken.includes(name) && used(code, name) && !known(code, name));
    const sources: [string, string[]][] = [
      ["react", missing(REACT)],
      ["@maya/kit", missing(KIT)],
      ["lucide-react", icons.filter((name) => !KIT.includes(name) && new RegExp(`<${name}[\\s/>]`).test(code) && !known(code, name))],
    ];
    const types = KIT_TYPES.filter((name) => new RegExp(`(?:: |<|as )${name}\\b`).test(code) && !known(code, name));
    const common = shared.filter((name) => new RegExp(`(?<![.\\w"'])${name}\\b(?!["':])`).test(code) && !known(code, name));
    const extra = [
      ...(common.length && path !== SHARED ? [`import { ${common.join(", ")} } from "${path.startsWith("src/components/") ? "./shared" : path === "src/app.config.tsx" ? "./components/shared" : "../components/shared"}";`] : []),
      ...(/\bReact\./.test(code) && !/import[^;]*\bReact\b/.test(code) ? ['import * as React from "react";'] : []),
      ...(types.length ? [`import type { ${types.join(", ")} } from "@maya/kit";`] : []),
    ];
    const added = [...extra, ...sources.filter(([, names]) => names.length).map(([from, names]) => `import { ${names.sort().join(", ")} } from "${from}";`)];
    return [path, added.length ? [...added, code].join(String.fromCharCode(10)) : code];
  }));
}
