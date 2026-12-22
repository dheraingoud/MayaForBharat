// Owner actions in the builder: plan, approve, edit, fix, stop and restore.
import { ConvexError, v, type Infer } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { memberMode, turnKind } from "./schema";
import { visibility } from "./model/access";
import { requireApp, requireOwner } from "./model/auth";
import { readFiles, writeFiles } from "./model/files";
import { launch, startWaiting } from "./model/launch";
import { applyPlan } from "./model/plan";
import { rollBack } from "./model/recover";
import { COLLECTION } from "./model/records";
import { freeSlug } from "./model/slug";
import { charge } from "./model/usage";

const MAX_REQUEST = 4000;
const MAX_APPS = 50;
const BACKGROUND = new Set(["fix", "review"]);

const clean = (text: string) => {
  const value = text.trim();
  if (!value || value.length > MAX_REQUEST) throw new ConvexError("Write a short request");
  return value;
};

async function startTurn(ctx: MutationCtx, appId: Id<"apps">, kind: Infer<typeof turnKind>, request: string, stage?: "check") {
  const latest = await ctx.db.query("turns").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").first();
  if (latest?.status === "running") {
    if (!BACKGROUND.has(latest.kind) || kind !== "edit") throw new ConvexError("MAYA is still working. Stop it first");
    await ctx.db.patch("turns", latest._id, { stopRequested: true, status: "stopped" });
    await rollBack(ctx, appId, "draft");
  }
  await charge(ctx, await requireOwner(ctx), "request");
  return launch(ctx, { appId, kind, request, stage });
}

export const createFromIdea = mutation({
  args: { idea: v.string() },
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx);
    const idea = clean(args.idea);
    const owned = await ctx.db.query("apps").withIndex("by_owner", (q) => q.eq("ownerId", ownerId)).take(MAX_APPS);
    if (owned.length >= MAX_APPS) throw new ConvexError("Delete an app before creating a new one");
    const name = idea.split(String.fromCharCode(10))[0].slice(0, 40);
    const appId = await ctx.db.insert("apps", { ownerId, idea, name, slug: await freeSlug(ctx, name), status: "draft" });
    await ctx.db.insert("messages", { appId, role: "owner", text: idea });
    await startTurn(ctx, appId, "plan", idea);
    return appId;
  },
});

export const approve = mutation({
  args: {
    appId: v.id("apps"),
    brief: v.object({
      name: v.string(),
      language: v.union(v.literal("hi"), v.literal("en")),
      theme: v.union(v.literal("saffron"), v.literal("forest"), v.literal("ocean"), v.literal("rose"), v.literal("midnight")),
      summary: v.string(),
      pages: v.array(v.object({ name: v.string(), purpose: v.string(), features: v.optional(v.array(v.string())) })),
      collections: v.array(v.object({ name: v.string(), publicRead: v.boolean(), publicCreate: v.boolean(), members: memberMode })),
    }),
  },
  handler: async (ctx, { appId, brief }) => {
    const app = await requireApp(ctx, appId);
    if (brief.collections.some((collection) => !COLLECTION.test(collection.name))) throw new ConvexError("Collection names are lowercase words");
    await applyPlan(ctx, app, brief);
    return startTurn(ctx, appId, "build", app.idea);
  },
});

export const send = mutation({
  args: { appId: v.id("apps"), text: v.string(), selection: v.optional(v.string()) },
  handler: async (ctx, { appId, text, selection }) => {
    const app = await requireApp(ctx, appId);
    const request = clean(text);
    await ctx.db.insert("messages", { appId, role: "owner", text: request });
    const files = await readFiles(ctx, appId);
    const latest = await ctx.db.query("turns").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").first();
    if (latest?.status === "running" && BACKGROUND.has(latest.kind)) await rollBack(ctx, appId, "draft");
    if (!app.brief || Object.keys(files).length === 0) {
      await ctx.db.patch("apps", appId, { idea: `${app.idea} ${request}`.slice(0, MAX_REQUEST), brief: undefined });
      return startTurn(ctx, appId, "plan", `${app.idea} ${request}`.slice(0, MAX_REQUEST));
    }
    const pointed = selection ? `${request} (The owner pointed at this element: ${selection.slice(0, 400)})` : request;
    return startTurn(ctx, appId, "edit", pointed);
  },
});

export const fix = mutation({
  args: { appId: v.id("apps"), errors: v.array(v.string()) },
  handler: async (ctx, { appId, errors }) => {
    await requireApp(ctx, appId);
    const request = errors.slice(0, 8).map((error) => error.slice(0, 600)).join(String.fromCharCode(10));
    return startTurn(ctx, appId, "fix", clean(request.slice(0, MAX_REQUEST)));
  },
});

export const retry = mutation({
  args: { appId: v.id("apps") },
  handler: async (ctx, { appId }) => {
    const app = await requireApp(ctx, appId);
    const last = await ctx.db.query("turns").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").first();
    if (last && (last.kind === "edit" || BACKGROUND.has(last.kind))) return startTurn(ctx, appId, last.kind, last.request);
    const written = last?.kind === "build" && last.stage === "check" && "src/app.config.tsx" in (await readFiles(ctx, appId));
    return startTurn(ctx, appId, app.brief ? "build" : "plan", app.idea, written ? "check" : undefined);
  },
});

export const stop = mutation({
  args: { appId: v.id("apps") },
  handler: async (ctx, { appId }) => {
    await requireApp(ctx, appId);
    const turn = await ctx.db.query("turns").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").first();
    if (turn?.status !== "running") return;
    await ctx.db.patch("turns", turn._id, { stopRequested: true, status: "stopped" });
    if (turn.kind !== "plan") await rollBack(ctx, appId, "draft");
    await startWaiting(ctx);
  },
});

export const claimReview = mutation({
  args: { turnId: v.id("turns") },
  handler: async (ctx, { turnId }) => {
    const turn = await ctx.db.get("turns", turnId);
    if (!turn) return null;
    await requireApp(ctx, turn.appId);
    if ((turn.kind !== "build" && turn.kind !== "review") || turn.status !== "done" || turn.reviewed) return null;
    await ctx.db.patch("turns", turnId, { reviewed: true });
    return turn.appId;
  },
});

export const restore = mutation({
  args: { versionId: v.id("versions") },
  handler: async (ctx, { versionId }) => {
    const version = await ctx.db.get("versions", versionId);
    if (!version) throw new ConvexError("Version not found");
    await requireApp(ctx, version.appId);
    await writeFiles(ctx, version.appId, JSON.parse(version.snapshot));
    await ctx.db.patch("apps", version.appId, { status: "ready" });
    await ctx.db.insert("versions", { appId: version.appId, note: `Restored: ${version.note.replace(/^(Restored: )+/, "")}`.slice(0, 120), snapshot: version.snapshot });
    await ctx.db.insert("messages", { appId: version.appId, role: "maya", text: `Restored: ${version.note}` });
  },
});

export const state = query({
  args: { appId: v.string() },
  handler: async (ctx, args) => {
    const appId = ctx.db.normalizeId("apps", args.appId);
    if (!appId) throw new ConvexError("App not found");
    const app = await requireApp(ctx, appId);
    const turn = await ctx.db.query("turns").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").first();
    const messages = await ctx.db.query("messages").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").take(100);
    const versions = await ctx.db.query("versions").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").take(20);
    return {
      app,
      visibility: await visibility(ctx, appId),
      turn,
      messages: messages.reverse(),
      files: await readFiles(ctx, appId),
      versions: versions.map(({ _id, note, _creationTime }) => ({ _id, note, _creationTime })),
    };
  },
});
