// Generate, then check and fix until clean.
import { autofix } from "./autofix";
import { createWorkspace, type Files, type Workspace } from "./workspace";

export const MAX_FIX_ROUNDS = 3;

export type BuildSteps = {
  generate: (workspace: Workspace) => Promise<{ summary: string }>;
  fix: (workspace: Workspace, errors: string[], escalate: boolean) => Promise<unknown>;
  check: (files: Files) => Promise<string[]>;
  save: (files: Files, errors: string[]) => Promise<unknown>;
  stopped: () => Promise<boolean>;
  note: (text: string) => Promise<unknown>;
};

export type BuildResult = { status: "done" | "failed" | "stopped"; summary: string; errors: string[]; rounds: number; files: Files };

export async function generateStage(initial: Files, steps: BuildSteps): Promise<{ files: Files; summary: string }> {
  const workspace = createWorkspace(initial);
  const { summary } = await steps.generate(workspace).catch(async (error: unknown) => {
    if (Object.keys(initial).length > 0 || workspace.list().length === 0) throw error;
    await steps.note("Generation ran long; checking what was written");
    return { summary: "" };
  });
  return { files: workspace.files(), summary };
}

export async function checkStage(generated: Files, appName: string, steps: BuildSteps, before: Files, summary = ""): Promise<BuildResult> {
  let workspace = createWorkspace(generated);

  for (let rounds = 0; ; rounds++) {
    workspace = createWorkspace(autofix(workspace.files(), appName, before));
    const files = workspace.files();
    const check = async () => ("src/app.config.tsx" in files ? steps.check(files) : ["No pages were written. Write src/pages and src/app.config.tsx"]);

    try {
      const errors = await check();
      await steps.save(files, errors);
      const result = { summary, errors, rounds, files };
      if (errors.length === 0) return { ...result, status: "done" };
      if (await steps.stopped()) return { ...result, status: "stopped" };
      if (rounds > MAX_FIX_ROUNDS) return { ...result, status: "failed" };
      await steps.note("Checking and polishing");
      await steps.fix(workspace, errors, rounds === MAX_FIX_ROUNDS);
    } catch (error) {
      const latest = autofix(workspace.files(), appName, before);
      if (!("src/app.config.tsx" in latest) || (await steps.check(latest)).length) throw error;
      await steps.note(`Stopped early, kept the last working version: ${String(error).slice(0, 160)}`).catch(() => {});
      return { status: "done", summary, errors: [], rounds, files: latest };
    }
  }
}

export async function buildApp(initial: Files, appName: string, steps: BuildSteps): Promise<BuildResult> {
  const { files, summary } = await generateStage(initial, steps);
  return checkStage(files, appName, steps, initial, summary);
}
