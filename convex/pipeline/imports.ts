// Adds the imports a generated file uses but forgot to declare.
import scaffold from "../../lib/scaffold/files.json";
import type { Files } from "./workspace";

const KIT = [...(scaffold.api as string).matchAll(/^export (?:function|const) ([A-Za-z]+)/gm)].map((match) => match[1]);
const REACT = ["useState", "useEffect", "useMemo", "useCallback", "useRef", "useId"];

const used = (code: string, name: string) => new RegExp(`<${name}[\\s/>]|(?<![.\\w])${name}\\s*[(<]`).test(code);
const known = (code: string, name: string) =>
  new RegExp(`import[^;]*?\\b${name}\\b[^;]*?from|(function|const|let|class|type|interface)\\s+${name}\\b|[{\\[,]\\s*${name}\\s*[,\\]}]\\s*=`).test(code);

export function addImports(files: Files, icons: string[]): Files {
  return Object.fromEntries(Object.entries(files).map(([path, code]) => {
    if (!path.endsWith(".tsx")) return [path, code];
    code = code.replace(/(useCollection\(\s*["'][\w-]+["'])\s*,\s*\[\]\s*\)/g, "$1)");
    const missing = (names: string[], taken: string[] = []) => names.filter((name) => !taken.includes(name) && used(code, name) && !known(code, name));
    const sources: [string, string[]][] = [
      ["react", missing(REACT)],
      ["@maya/kit", missing(KIT)],
      ["lucide-react", icons.filter((name) => !KIT.includes(name) && new RegExp(`<${name}[\\s/>]`).test(code) && !known(code, name))],
    ];
    const added = sources.filter(([, names]) => names.length).map(([from, names]) => `import { ${names.sort().join(", ")} } from "${from}";`);
    return [path, added.length ? [...added, code].join(String.fromCharCode(10)) : code];
  }));
}
