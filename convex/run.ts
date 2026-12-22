"use node";
// Node actions that run the planner and the generate, check and fix pipeline.
import { generateText, hasToolCall, tool, type LanguageModel } from "ai";
import { v } from "convex/values";
import { z } from "zod";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalAction, type ActionCtx } from "./_generated/server";
import { MODEL_ROLES, optionsFor, type ModelRole } from "./llm/models";
import { createNim } from "./llm/nim";
import { runAgent, type AgentRun } from "./pipeline/agent";
import { briefSchema, readPlan, type Brief } from "./pipeline/brief";
import { incomplete } from "./pipeline/complete";
import { missingFeatures } from "./pipeline/critic";
import { checkStage, generateStage, type BuildSteps } from "./pipeline/loop";
import { writePages } from "./pipeline/pages";
import { policy } from "./pipeline/policy";
import { editPrompt, extendPrompt, fixPrompt, generatePrompt, instructionsFor, plannerInstructions, requestContext } from "./pipeline/prompts";
import { typecheck } from "./pipeline/typecheck";
import type { Workspace } from "./pipeline/workspace";
import { composeApp } from "../lib/scaffold/compose";

const MAX_CALLS = 110;
const DEADLINE_MS = 9 * 60_000;
const GENERATION_MS = 6 * 60_000;

function modelsFor(role: ModelRole): LanguageModel[] {
  const nim = createNim();
  return MODEL_ROLES[role].map((id) => nim(id));
}

const UNDONE = {
  en: { edit: "I could not make that change work, so your app is as it was before. Press Try again or say it differently.", fix: "I could not improve it safely, so I kept your app as it was.", build: "I could not finish this cleanly. Please try again.", review: "I could not add the missing parts safely, so your app stays as it was built." },
  hi: { edit: "यह बदलाव ठीक से नहीं हो पाया, इसलिए आपकी app पहले जैसी ही है। फिर कोशिश करें या दूसरे शब्दों में बताएं।", fix: "सुधार सुरक्षित नहीं था, इसलिए app पहले जैसी ही रखी है।", build: "App पूरी नहीं बन पाई। फिर से कोशिश करें।", review: "बाकी हिस्से ठीक से नहीं जुड़ पाए, इसलिए app वैसी ही है जैसी बनी थी।" },
};

const UNCHECKED = { en: "I could not run the feature check this time. Your app is unchanged.", hi: "इस बार features की जाँच नहीं हो पाई। App वैसी ही है।" };
const UNFINISHED = { en: "These parts still need your details, tell me what to show there: ", hi: "इन हिस्सों में आपकी जानकारी चाहिए, बताइए वहाँ क्या दिखाना है: " };

const unfinished = (files: Record<string, string>, language: "en" | "hi") => {
  const names = [...new Set(incomplete(files).flatMap((gap) => /([A-Za-z0-9_-]+)[.]tsx?/.exec(gap)?.[1] ?? []))].slice(0, 3);
  return names.length ? [UNFINISHED[language] + names.join(", ")] : [];
};

const CHECKED = { en: "I checked every feature.", hi: "मैंने हर feature जाँच लिया।" };

const friendly = (error: unknown) => {
  const text = String((error as Error)?.message ?? error);
  if (/429|rate limit/i.test(text)) return "MAYA is busy right now. Please try again in a minute.";
  if (/stopped responding|timeout|abort/i.test(text)) return "That took too long. Please try again.";
  return "Something went wrong while building. Please try again.";
};

async function plannedBrief(idea: string): Promise<Brief | null> {
  let failure: unknown;
  let refusals = 0;
  for (const model of modelsFor("planner")) {
    try {
      const result = await generateText({
        model,
        instructions: plannerInstructions,
        prompt: idea,
        tools: {
          submit_plan: tool({ description: "Submit the app plan", inputSchema: briefSchema }),
          refuse: tool({ description: "Refuse an idea that is not allowed", inputSchema: z.object({ reason: z.string() }) }),
        },
        toolChoice: "required",
        stopWhen: [hasToolCall("submit_plan"), hasToolCall("refuse")],
        maxRetries: 1,
        providerOptions: optionsFor((model as { modelId: string }).modelId),
        abortSignal: AbortSignal.timeout(90_000),
      });
      const brief = readPlan(result.toolCalls);
      if (brief) return brief;
      refusals++;
    } catch (error) {
      failure = error;
    }
  }
  if (refusals) return null;
  throw failure;
}

export const plan = internalAction({
  args: { turnId: v.id("turns") },
  handler: async (ctx, { turnId }) => {
    const context = await ctx.runQuery(internal.turns.context, { turnId });
    if (!context) return;
    try {
      const brief = await plannedBrief(context.turn.request);
      await ctx.runMutation(internal.turns.finish, brief
        ? { turnId, status: "done", message: brief.summary, errors: [], brief: JSON.stringify(brief) }
        : { turnId, status: "stopped", message: "MAYA इस तरह की app नहीं बनाती। · MAYA cannot build this kind of app.", errors: [] });
    } catch (error) {
      console.error(error);
      await ctx.runMutation(internal.turns.finish, { turnId, status: "failed", message: friendly(error), errors: [String(error).slice(0, 500)] });
    }
  },
});

function session(ctx: ActionCtx, turnId: Id<"turns">, brief: Brief, spent: number) {
  const stop = new AbortController();
  const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(DEADLINE_MS)]);
  let calls = spent;
  const progress = async (event?: { type: string; text: string }, files?: Record<string, string>) => {
    const running = await ctx.runMutation(internal.turns.progress, { turnId, event, files });
    if (!running) stop.abort(new Error("Stopped by owner"));
    return running;
  };
  const watch = setInterval(() => void progress().catch(() => {}), 4000);

  const agent = (run: Pick<AgentRun, "models" | "prompt" | "workspace" | "surgical">, budgetMs?: number) =>
    runAgent({
      ...run,
      instructions: instructionsFor(brief),
      signal: budgetMs ? AbortSignal.any([signal, AbortSignal.timeout(budgetMs)]) : signal,
      onEvent: (event) => progress(event, event.type === "write" || event.type === "edit" ? run.workspace.files() : undefined),
      onStep: () => {
        if (++calls > MAX_CALLS) stop.abort(new Error("Reached the model call limit"));
      },
    });

  const pages = (idea: string, workspace: Workspace) => writePages({
    idea, brief, workspace, models: modelsFor("generator"), instructions: instructionsFor(brief),
    signal: AbortSignal.any([signal, AbortSignal.timeout(GENERATION_MS)]),
    onEvent: (event) => progress(event, workspace.files()),
    onStep: () => {
      if (++calls > MAX_CALLS) stop.abort(new Error("Reached the model call limit"));
    },
  });

  return { agent, pages, progress, stopped: async () => !(await progress()), calls: () => calls, close: () => clearInterval(watch) };
}

export const build = internalAction({
  args: { turnId: v.id("turns") },
  handler: async (ctx, { turnId }) => {
    const context = await ctx.runQuery(internal.turns.context, { turnId });
    if (!context || context.turn.status !== "running") return;
    const { turn, app, files, before, asked } = context;
    const staged = turn.kind === "build" || turn.kind === "edit";
    const checking = turn.stage === "check";
    const brief = briefSchema.parse(JSON.parse(app.brief ?? "{}"));
    const first = turn.kind === "build";
    const surgical = !first;
    const background = requestContext(app.idea, brief, asked);
    const apology = turn.kind === "plan" ? "build" : turn.kind;
    const goal = first ? generatePrompt(app.idea, brief) : turn.kind === "edit" ? `${background}
The change being made now: ${turn.request}` : background;
    const run = session(ctx, turnId, brief, turn.calls ?? 0);
    const repair = (workspace: Workspace, errors: string[], escalate: boolean) =>
      run.agent({ models: modelsFor(escalate ? "generator" : "fixer").slice(escalate ? 1 : 0), prompt: fixPrompt(errors, workspace.files(), goal), workspace, surgical });

    try {
      const steps: BuildSteps = {
        generate: async (workspace) => {
          if (turn.kind === "review") {
            const judged = await missingFeatures(modelsFor("reviewer")[0], brief, files).catch(() => null);
            if (!judged) return { summary: UNCHECKED[brief.language] };
            const gaps = [...incomplete(files), ...judged];
            if (gaps.length === 0) return { summary: "" };
            await run.progress({ type: "check", text: ["Missing or unfinished:", ...gaps].join(String.fromCharCode(10)).slice(0, 900) });
            await run.agent({ models: modelsFor("generator"), prompt: extendPrompt(gaps, workspace.files(), goal), workspace, surgical }, GENERATION_MS).catch((error: unknown) => {
              if (JSON.stringify(workspace.files()) === JSON.stringify(files)) throw error;
            });
            return { summary: "" };
          }
          if (turn.kind === "fix") {
            await repair(workspace, turn.request.split(String.fromCharCode(10)), false);
            return { summary: "" };
          }
          if (first) {
            await run.progress({ type: "note", text: "Building your app" });
            const { missing } = await run.pages(turn.request, workspace);
            if (missing.length === 0) return { summary: "" };
            if (missing.length === brief.pages.length) throw new Error("No page could be written");
            const rest = `${generatePrompt(turn.request, brief)}

These files are already written: ${workspace.list().join(", ")}
Write only these missing pages, then call finish: ${missing.join(", ")}`;
            return run.agent({ models: modelsFor("generator"), prompt: rest, workspace, surgical: true }, GENERATION_MS);
          }
          const prompt = editPrompt(turn.request, workspace.files(), background);
          await run.progress({ type: "note", text: "Making your change" });
          const outcome = await run.agent({ models: modelsFor("generator"), prompt, workspace, surgical });
          if (outcome.changed === 0) throw new Error("No change was made");
          return outcome;
        },
        fix: repair,
        check: async (next) => {
          const errors = [...policy(next, first ? brief.collections : null), ...typecheck(composeApp(next).files)];
          const found = errors.length ? [String(errors.length) + " problem(s) found", ...errors.slice(0, 4)] : ["Types and rules check passed"];
          await run.progress({ type: "check", text: found.join(String.fromCharCode(10)).slice(0, 900) });
          return errors;
        },
        save: (next) => run.progress(undefined, next),
        stopped: run.stopped,
        note: (text) => run.progress({ type: "note", text }),
      };
      if (staged && !checking) {
        const generated = await generateStage(turn.kind === "build" ? {} : files, steps);
        await ctx.runMutation(internal.turns.advance, { turnId, files: generated.files, summary: generated.summary, calls: run.calls() });
        return;
      }
      const result = checking
        ? await checkStage(files, app.name, steps, before, turn.summary)
        : await generateStage(files, steps).then(({ files: next, summary }) => checkStage(next, app.name, steps, files, summary));
      const done = result.status === "done";
      const unchanged = turn.kind === "review" && JSON.stringify(result.files) === JSON.stringify(files);
      const fallback = turn.kind === "review" ? CHECKED[brief.language] : brief.language === "hi" ? "हो गया। देखिए।" : "Done. Take a look.";
      await ctx.runMutation(internal.turns.finish, {
        turnId,
        status: result.status,
        message: done ? [result.summary || fallback, ...(turn.kind === "review" ? unfinished(result.files, brief.language) : [])].join(String.fromCharCode(10)) : UNDONE[brief.language][apology],
        errors: result.errors,
        files: unchanged ? undefined : result.files,
      });
    } catch (error) {
      console.error(error);
      const message = turn.kind === "build" ? friendly(error) : UNDONE[brief.language][apology];
      await ctx.runMutation(internal.turns.finish, { turnId, status: "failed", message, errors: [String(error).slice(0, 500)] });
    } finally {
      run.close();
    }
  },
});
