// First build of an app: MAYA writes the settings, one model call writes shared data, then every page is written at once.
import type { LanguageModel } from "ai";
import { runAgent, type AgentEvent } from "./agent";
import type { Brief } from "./brief";
import { createWorkspace, type Files, type Workspace } from "./workspace";

export const SHARED = "src/components/shared.ts";
const SECOND_MODEL_MS = 15_000;

export type PagePlan = { component: string; path: string; label: string; file: string };

const pascal = (name: string) => (name.match(/[A-Za-z0-9]+/g) ?? []).map((word) => word[0].toUpperCase() + word.slice(1)).join("").replace(/^[0-9]+/, "");

export function pagePlans(brief: Brief): PagePlan[] {
  const taken = new Set<string>(["App"]);
  return brief.pages.map((page, index) => {
    const base = pascal(page.name).slice(0, 30) || `Page${index + 1}`;
    const component = taken.has(base) ? `${base}${index + 1}` : base;
    taken.add(component);
    return { component, path: index === 0 ? "/" : `/${component.toLowerCase()}`, label: page.name, file: `src/pages/${component}.tsx` };
  });
}

export const appConfig = (brief: Brief, plans: PagePlan[]) => `import { defineApp } from "@maya/app";
${plans.map(({ component }) => `import ${component} from "./pages/${component}";`).join("\n")}

export default defineApp({
  name: ${JSON.stringify(brief.name)},
  theme: ${JSON.stringify(brief.theme)},
  routes: [
${plans.map(({ component, path, label }) => `    { path: ${JSON.stringify(path)}, label: ${JSON.stringify(label)}, element: <${component} /> },`).join("\n")}
  ],
});
`;

const map = (plans: PagePlan[]) => plans.map(({ file, path, label }) => `- ${file} at "${path}" (${label})`).join("\n");

export const sharedPrompt = (idea: string, brief: Brief, plans: PagePlan[]) => `Owner's idea: ${idea}

Plan:
${JSON.stringify(brief, null, 2)}

Several people will now write these pages at the same time:
${map(plans)}

Write only ${SHARED}, so that their pages agree. Export from it:
- a TypeScript type for one entry of every saved list, with plain text, number or true/false fields,
- the sample data, options, prices and texts that more than one page needs, complete and realistic,
- any calculation that more than one page needs, as a working function.
No JSX, no React, no useCollection, nothing only one page needs. Keep it short. Then stop.`;

export const pagePrompt = (idea: string, brief: Brief, plans: PagePlan[], index: number, shared: string) => `Owner's idea: ${idea}

Plan:
${JSON.stringify(brief, null, 2)}

All pages, written at the same time by different people:
${map(plans)}

You write only ${plans[index].file}, with every feature listed for "${brief.pages[index].name}". src/app.config.tsx already exists. Link to the other pages by their address above. Show one item in a Dialog or with ?id= in the address, never with a new page.
If the page gets long, put parts in src/components/${plans[index].component}Something.tsx and write those first.
${shared ? `\n${SHARED} exists. Import what you need from "../components/shared" and do not repeat it. Always name the entry type: useCollection<Entry>("list"):\n${shared}\n` : ""}
Use theme "${brief.theme}". Write the complete file now.`;

const IMPORT = /from ["']([.]{1,2}[/][^"']+)["']/g;

function ready(files: Files, file: string) {
  if (!files[file]) return false;
  return [...files[file].matchAll(IMPORT)].every(([, target]) => {
    const path = new URL(target, `file:///${file}`).pathname.slice(1);
    return [path, `${path}.ts`, `${path}.tsx`].some((name) => name in files);
  });
}

type Job = { file: string; prompt: string; mayWrite: (path: string) => boolean };
type Shared = { models: LanguageModel[]; instructions: string; signal: AbortSignal; given: Files; onStep: () => unknown; secondAfterMs?: number };

function ownFilesOnly(given: Files, job: Job): Workspace {
  const inner = createWorkspace(given);
  return {
    ...inner,
    write: (path, content) => (job.mayWrite(path) ? inner.write(path, content) : { ok: false, error: `Someone else writes ${path}. Write only ${job.file}` }),
  };
}

export async function firstToFinish(job: Job, { models, instructions, signal, given, onStep, secondAfterMs = SECOND_MODEL_MS }: Shared): Promise<Files> {
  const done = new AbortController();
  const stop = AbortSignal.any([signal, done.signal]);

  const attempt = async (model: LanguageModel) => {
    const workspace = ownFilesOnly(given, job);
    await runAgent({ models: [model], instructions, prompt: job.prompt, workspace, signal: stop, maxSteps: 8, onStep, enough: () => ready(workspace.files(), job.file) });
    const files = workspace.files();
    if (!ready(files, job.file)) throw new Error(`${job.file} was not finished`);
    return Object.fromEntries(Object.entries(files).filter(([path]) => job.mayWrite(path)));
  };

  try {
    return await new Promise<Files>((resolve, reject) => {
      let next = 0;
      let failed = 0;
      const start = () => {
        const model = models[next++];
        if (!model || stop.aborted) return;
        const timer = setTimeout(start, secondAfterMs);
        attempt(model).then(resolve, (error) => {
          clearTimeout(timer);
          if (++failed === models.length || signal.aborted) reject(error);
          else if (failed === next) start();
        });
        stop.addEventListener("abort", () => clearTimeout(timer), { once: true });
      };
      start();
    });
  } finally {
    done.abort(new Error("Another model finished first"));
  }
}

export type FirstBuild = Omit<Shared, "given"> & { idea: string; brief: Brief; workspace: Workspace; onEvent: (event: AgentEvent) => unknown };

export async function writePages({ idea, brief, workspace, onEvent, ...shared }: FirstBuild): Promise<{ missing: string[] }> {
  const plans = pagePlans(brief);
  const keep = async (files: Files) => {
    for (const [path, content] of Object.entries(files)) workspace.write(path, content);
    for (const path of Object.keys(files)) await onEvent({ type: "write", text: path });
  };

  if (plans.length > 1) {
    const job = { file: SHARED, prompt: sharedPrompt(idea, brief, plans), mayWrite: (path: string) => path === SHARED };
    await keep(await firstToFinish(job, { ...shared, given: {} }).catch(() => ({})));
  }
  const given = workspace.files();
  const written = await Promise.allSettled(plans.map(async ({ file, component }, index) => {
    const mayWrite = (path: string) => path === file || path.startsWith(`src/components/${component}`);
    await keep(await firstToFinish({ file, prompt: pagePrompt(idea, brief, plans, index, given[SHARED] ?? ""), mayWrite }, { ...shared, given }));
  }));
  await keep({ "src/app.config.tsx": appConfig(brief, plans) });
  return { missing: plans.filter((_, index) => written[index].status === "rejected").map(({ file }) => file) };
}
