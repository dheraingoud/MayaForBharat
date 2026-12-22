// Packs the kit, scaffold and sample sources into lib/scaffold/files.json.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const EOL = String.fromCharCode(10);
const DOCUMENTED = ["ui.tsx", "layout.tsx", "controls.tsx", "charts.tsx", "blocks.tsx", "sections.tsx", "data-blocks.tsx", "data.ts", "records.tsx", "members.tsx"];

const read = (directory, prefix) =>
  readdirSync(directory).sort().flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return read(path, `${prefix}${name}/`);
    return /[.](tsx?|css)$/.test(name) ? [[prefix + name, readFileSync(path, "utf8").split(String.fromCharCode(13)).join("")]] : [];
  });

const signature = (line) => (line.startsWith("export function") && line.endsWith(" {") ? line.slice(0, -2) : line);

const wholeTypes = (source) =>
  source.replace(/^(export type [A-Z][^=]*= [{])$([^]*?)^[}];$/gm, (_, head, body) => `${head} ${body.trim().split(EOL).map((line) => line.trim()).join(" ")} };`);

const spelledOut = (source) =>
  source.replace(/keyof typeof ([A-Z]+)( [|] [(]string & [{][}][)])?/g, (whole, name) => {
    const table = new RegExp(`^const ${name} = [{]([^]*?)[}];$`, "m").exec(source)?.[1];
    return table ? [...table.matchAll(/(?:^|[,{]|\n)\s*"?([\w-]+)"?: "/g)].map((match) => `"${match[1]}"`).join(" | ") : whole;
  });

const kitApi = (files) =>
  DOCUMENTED.flatMap((name) => wholeTypes(spelledOut(files[`src/kit/${name}`])).split(EOL))
    .filter((line) => /^export (function|type [A-Z]|const rupees)/.test(line) && !line.startsWith("type Loose") && !line.includes("resetMemoryStore") && !line.startsWith("export type {"))
    .map(signature)
    .join(EOL);

export const buildScaffold = () => {
  const { "src/theme.css": theme, ...scaffold } = Object.fromEntries(read("templates/scaffold", "src/"));
  const files = { ...scaffold, ...Object.fromEntries(read("kit", "src/kit/")) };
  return { files, api: kitApi(files), theme, sample: Object.fromEntries(read("templates/sample", "src/")), examples: Object.fromEntries(read("templates/examples", "src/pages/")) };
};

if (process.argv[1]?.endsWith("build-scaffold.mjs")) {
  writeFileSync("lib/scaffold/files.json", `${JSON.stringify(buildScaffold(), null, 1)}\n`);
}
