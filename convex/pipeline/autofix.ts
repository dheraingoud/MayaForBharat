// Repairs that need no model: missing default exports and a missing app.config.
import icons from "../../lib/scaffold/icons.json";
import { addImports } from "./imports";
import type { Files } from "./workspace";

const PAGE = /^src[/]pages[/]([A-Za-z0-9_]+)[.]tsx$/;
const HOME = /^(home|shop|index|dashboard)$/i;

const config = (appName: string, pages: string[]) => `import { defineApp } from "@maya/app";
${pages.map((page) => `import ${page} from "./pages/${page}";`).join(String.fromCharCode(10))}

export default defineApp({
  name: ${JSON.stringify(appName)},
  theme: "saffron",
  routes: [
${pages.map((page, index) => `    { path: "${index === 0 ? "/" : `/${page.toLowerCase()}`}", label: "${page}", element: <${page} /> },`).join(String.fromCharCode(10))}
  ],
});
`;

const spaced = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1 $2");

function addRoutes(source: string, pages: string[]) {
  const open = source.indexOf("[", source.indexOf("routes:"));
  let depth = 0;
  let close = -1;
  for (let i = open; open >= 0 && i < source.length; i++) {
    if (source[i] === "[") depth++;
    if (source[i] === "]" && --depth === 0) {
      close = i;
      break;
    }
  }
  if (close < 0) return source;
  const before = source.slice(0, close).trimEnd();
  const entries = pages.map((page) => `    { path: "/${page.toLowerCase()}", label: "${spaced(page)}", element: <${page} /> },`);
  const routes = [before.endsWith(",") || before.endsWith("[") ? before : `${before},`, ...entries].join(String.fromCharCode(10));
  const imports = pages.map((page) => `import ${page} from "./pages/${page}";`).join(String.fromCharCode(10));
  return `${imports}${String.fromCharCode(10)}${routes}${String.fromCharCode(10)}  ${source.slice(close)}`;
}

export function autofix(input: Files, appName: string, before: Files = {}, iconNames: string[] = icons): Files {
  const files = addImports(input, iconNames);
  const pages = Object.keys(files).flatMap((path) => PAGE.exec(path)?.[1] ?? []);

  for (const page of pages) {
    const path = `src/pages/${page}.tsx`;
    const named = [`export function ${page}(`, `export const ${page} `, `export const ${page}:`].some((start) => files[path].includes(start));
    if (named && !files[path].includes("export default")) files[path] = `${files[path].trimEnd()}

export default ${page};
`;
  }

  if (!files["src/app.config.tsx"] && pages.length) {
    const ordered = [...pages].sort((a, b) => Number(HOME.test(b)) - Number(HOME.test(a)));
    files["src/app.config.tsx"] = config(appName, ordered);
  }

  const orphans = pages.filter((page) => {
    if (`src/pages/${page}.tsx` in before) return false;
    const used = new RegExp(`from ["'][^"']*/${page}["']`);
    return !Object.values(files).some((code) => used.test(code));
  });
  if (orphans.length && files["src/app.config.tsx"]) files["src/app.config.tsx"] = addRoutes(files["src/app.config.tsx"], orphans);

  return files;
}
