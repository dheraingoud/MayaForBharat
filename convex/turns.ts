// Progress writes made by the running pipeline, and the sweeper for stalled turns.
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, internalQuery, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { readFiles, writeFiles } from "./model/files";
import { launch, startWaiting } from "./model/launch";
import { rollBack } from "./model/recover";
import { briefSchema } from "./pipeline/brief";
import { usedCollections } from "./pipeline/policy";

const STALL_MS = 5 * 60_000;
const turnId = { turnId: v.id("turns") };
const filesArg = v.record(v.string(), v.string());

async function declareCollections(ctx: MutationCtx, appId: Id<"apps">, files: Record<string, string>) {
  const app = await ctx.db.get("apps", appId);
  const planned = briefSchema.safeParse(JSON.parse(app?.brief ?? "null")).data?.collections ?? [];
  const publicCreate = planned.length === 0 || planned.some((collection) => collection.publicRead || collection.publicCreate);
  const members = planned.some((collection) => collection.members) ? ("own" as const) : undefined;
  const known = await ctx.db.query("collections").withIndex("by_app_name", (q) => q.eq("appId", appId)).take(20);
  for (const name of usedCollections(files)) {
    if (known.some((collection) => collection.name === name)) continue;
    await ctx.db.insert("collections", { appId, name, publicRead: false, publicCreate: publicCreate && !members, members });
  }
}

const CHECKING = {
  en: "Your app is ready to use. I am now checking every feature and adding what is missing.",
  hi: "आपकी app तैयार है। अब मैं हर feature जाँचकर जो कमी है वह पूरी कर रही हूँ।",
};

async function startReview(ctx: MutationCtx, appId: Id<"apps">) {
  const app = await ctx.db.get("apps", appId);
  const brief = briefSchema.safeParse(JSON.parse(app?.brief ?? "null"));
  if (!brief.success || brief.data.pages.every((page) => page.features.length === 0)) return;
  await ctx.db.insert("messages", { appId, role: "maya", text: CHECKING[brief.data.language] });
  await launch(ctx, { appId, kind: "review", request: "Check every feature" });
}

export const context = internalQuery({
  args: turnId,
  handler: async (ctx, args) => {
    const turn = await ctx.db.get("turns", args.turnId);
    const app = turn && (await ctx.db.get("apps", turn.appId));
    if (!turn || !app) return null;
    const messages = await ctx.db.query("messages").withIndex("by_app", (q) => q.eq("appId", app._id)).order("desc").take(30);
    const asked = messages.filter((message) => message.role === "owner" && message.text !== app.idea && message.text !== turn.request).slice(0, 6).reverse();
    const version = turn.kind === "build" ? null : await ctx.db.query("versions").withIndex("by_app", (q) => q.eq("appId", app._id)).order("desc").first();
    const before: Record<string, string> = version ? JSON.parse(version.snapshot) : {};
    return { turn, app, before, files: await readFiles(ctx, app._id), asked: asked.map((message) => message.text.slice(0, 500)) };
  },
});

export const progress = internalMutation({
  args: { ...turnId, event: v.optional(v.object({ type: v.string(), text: v.string() })), files: v.optional(filesArg) },
  handler: async (ctx, { turnId, event, files }) => {
    const turn = await ctx.db.get("turns", turnId);
    if (!turn || turn.status !== "running") return false;
    const events = event ? [...turn.events, event].slice(-60) : turn.events;
    await ctx.db.patch("turns", turnId, { events, lastProgressAt: Date.now() });
    if (files) await writeFiles(ctx, turn.appId, files);
    return true;
  },
});

export const advance = internalMutation({
  args: { ...turnId, files: filesArg, summary: v.string(), calls: v.number() },
  handler: async (ctx, { turnId, files, summary, calls }) => {
    const turn = await ctx.db.get("turns", turnId);
    if (!turn || turn.status !== "running") return;
    await writeFiles(ctx, turn.appId, files);
    await ctx.db.patch("turns", turnId, { stage: "check", summary, calls, lastProgressAt: Date.now() });
    await ctx.scheduler.runAfter(0, internal.run.build, { turnId });
  },
});

export const finish = internalMutation({
  args: {
    ...turnId,
    status: v.union(v.literal("done"), v.literal("failed"), v.literal("stopped")),
    message: v.string(),
    errors: v.array(v.string()),
    brief: v.optional(v.string()),
    files: v.optional(filesArg),
  },
  handler: async (ctx, { turnId, status, message, errors, brief, files }) => {
    const turn = await ctx.db.get("turns", turnId);
    if (!turn || turn.status !== "running") return;
    await ctx.db.patch("turns", turnId, { status, errors: errors.slice(0, 12), lastProgressAt: Date.now() });
    await startWaiting(ctx);
    await ctx.db.insert("messages", { appId: turn.appId, role: "maya", text: message });
    if (files) await writeFiles(ctx, turn.appId, files);
    if (brief) await ctx.db.patch("apps", turn.appId, { brief });
    if (turn.kind === "plan") return;
    if (status !== "done") return rollBack(ctx, turn.appId, "failed");
    await ctx.db.patch("apps", turn.appId, { status: "ready" });
    if (files) {
      await declareCollections(ctx, turn.appId, files);
      const note = turn.kind === "fix" ? "Polish" : turn.kind === "review" ? "Added missing features" : turn.request.slice(0, 120);
      await ctx.db.insert("versions", { appId: turn.appId, note, snapshot: JSON.stringify(files) });
    }
    if (turn.kind === "build") await startReview(ctx, turn.appId);
  },
});

export const polish = internalMutation({
  args: { appId: v.id("apps"), issues: v.array(v.string()) },
  handler: async (ctx, { appId, issues }) => {
    const latest = await ctx.db.query("turns").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").first();
    if (latest?.status === "running") return;
    const request = issues.join(String.fromCharCode(10)).slice(0, 2000);
    await launch(ctx, { appId, kind: "fix", request });
  },
});

export const sweep = internalMutation({
  args: {},
  handler: async (ctx) => {
    const stalled = await ctx.db
      .query("turns")
      .withIndex("by_status", (q) => q.eq("status", "running").lt("lastProgressAt", Date.now() - STALL_MS))
      .filter((q) => q.neq(q.field("waiting"), true))
      .take(50);
    for (const turn of stalled) {
      await ctx.db.patch("turns", turn._id, { status: "failed", errors: ["Stopped responding"] });
      await ctx.db.insert("messages", { appId: turn.appId, role: "maya", text: "That took too long. Please try again." });
      if (turn.kind !== "plan") await rollBack(ctx, turn.appId, "failed");
    }
    await startWaiting(ctx);
    return stalled.length;
  },
});
