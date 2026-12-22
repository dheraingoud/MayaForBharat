// One tool-using model run over a workspace, with a stall watchdog and fallback models.
import { isStepCount, streamText, tool, type LanguageModel } from "ai";
import { z } from "zod";
import icons from "../../lib/scaffold/icons.json";
import { optionsFor } from "../llm/models";
import { rewrite } from "./suspense";
import type { Outcome, Workspace } from "./workspace";

export type AgentEvent = { type: "write" | "edit" | "note" | "model"; text: string };

export type AgentRun = {
  models: LanguageModel[];
  instructions: string;
  prompt: string;
  workspace: Workspace;
  maxSteps?: number;
  surgical?: boolean;
  stallMs?: number;
  signal?: AbortSignal;
  enough?: () => boolean;
  onEvent?: (event: AgentEvent) => unknown;
  onStep?: () => unknown;
};

export type AgentResult = { summary: string; steps: number; changed: number };

type State = { summary: string; changed: number };

const SMALL_FILE = 1500;
const MAX_WRITES_PER_FILE = 3;

function tools(run: AgentRun, state: State) {
  const { workspace, onEvent } = run;
  const warned = new Set<string>();
  const writes = new Map<string, number>();
  const looping = (path: string): Outcome | null => {
    writes.set(path, (writes.get(path) ?? 0) + 1);
    if (writes.get(path)! <= MAX_WRITES_PER_FILE) return null;
    return { ok: false, error: `${path} is already saved. Do not write it again. Written so far: ${workspace.list().join(", ")}. Write only the files still missing, then call finish` };
  };
  const rewriting = (path: string): Outcome | null => {
    if (!run.surgical || run.prompt.includes(`rewrite ${path} completely`) || warned.has(path) || (workspace.read(path)?.length ?? 0) <= SMALL_FILE) return null;
    warned.add(path);
    return { ok: false, error: `${path} already exists. Change it with edit_file. Call write_file again only if most of the file must change` };
  };
  const saved = async (type: "write" | "edit", path: string, outcome: Outcome) => {
    if (outcome.ok) {
      state.changed++;
      await onEvent?.({ type, text: path });
    }
    return outcome;
  };
  return {
    write_file: tool({
      description: "Create or replace one file",
      inputSchema: z.object({ path: z.string(), content: z.string() }),
      execute: async ({ path, content }) => looping(path) ?? rewriting(path) ?? saved("write", path, workspace.write(path, rewrite(content, icons))),
    }),
    edit_file: tool({
      description: "Replace exact text in an existing file. Each old must match exactly once",
      inputSchema: z.object({ path: z.string(), edits: z.array(z.object({ old: z.string(), new: z.string() })).min(1).max(20) }),
      execute: ({ path, edits }) =>
        saved("edit", path, workspace.edit(path, edits.map((edit) => ({ old: edit.old, new: rewrite(edit.new, icons) })))),
    }),
    read_file: tool({
      description: "Read one file",
      inputSchema: z.object({ path: z.string() }),
      execute: async ({ path }) => workspace.read(path) ?? `No file ${path}. Files: ${workspace.list().join(", ")}`,
    }),
    finish: tool({
      description: "Call once when the work is done",
      inputSchema: z.object({ summary: z.string().describe("One sentence for the owner") }),
      execute: async ({ summary }) => {
        if (state.changed === 0 && !warned.has("finish")) {
          warned.add("finish");
          return { ok: false, error: "Nothing has been written yet. Write the files with write_file or edit_file first" };
        }
        state.summary = summary.slice(0, 300);
        return { ok: true };
      },
    }),
  };
}

const handover = (prompt: string, paths: string[]) => `${prompt}

A previous attempt stopped partway. These files are already written: ${paths.join(", ")}
Read them, complete only what is missing, then call finish.`;

async function attempt(run: AgentRun, model: LanguageModel, prompt: string, state: State) {
  const stall = new AbortController();
  const stallMs = run.stallMs ?? 90_000;
  const arm = () => setTimeout(() => stall.abort(new Error("The model stopped responding")), stallMs);
  let timer = arm();
  let steps = 0;
  try {
    const result = streamText({
      model,
      instructions: run.instructions,
      prompt,
      tools: tools(run, state),
      maxRetries: 1,
      providerOptions: optionsFor(typeof model === "string" ? model : model.modelId),
      maxOutputTokens: 32_000,
      abortSignal: run.signal ? AbortSignal.any([run.signal, stall.signal]) : stall.signal,
      stopWhen: [isStepCount(run.maxSteps ?? 22), () => state.summary !== "", () => run.enough?.() ?? false],
      onError: () => {},
    });
    for await (const part of result.stream) {
      if (!part.type.startsWith("reasoning")) {
        clearTimeout(timer);
        timer = arm();
      }
      if (part.type === "error") throw part.error;
      if (part.type === "abort") throw stall.signal.reason ?? run.signal?.reason ?? new Error("Stopped");
      if (part.type === "finish-step") {
        steps++;
        await run.onStep?.();
      }
    }
    if (stall.signal.aborted) throw stall.signal.reason;
    return steps;
  } catch (error) {
    throw stall.signal.aborted ? stall.signal.reason : error;
  } finally {
    clearTimeout(timer);
  }
}

export async function runAgent(run: AgentRun): Promise<AgentResult> {
  const state: State = { summary: "", changed: 0 };
  let failure: unknown = new Error("No model configured");
  for (const [index, model] of run.models.entries()) {
    const last = index === run.models.length - 1;
    try {
      const prompt = state.changed > 0 ? handover(run.prompt, run.workspace.list()) : run.prompt;
      const steps = await attempt(run, model, prompt, state);
      if (state.changed > 0 || last) return { summary: state.summary, steps, changed: state.changed };
      state.summary = "";
    } catch (error) {
      if (run.signal?.aborted || last) throw error;
      failure = error;
    }
    await run.onEvent?.({ type: "model", text: "Switching to a backup model" });
  }
  throw failure;
}
