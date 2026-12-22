// Builds one golden idea each night and records whether it worked, so a broken model or change is noticed early.
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { deleteApp } from "./model/delete";
import { launch } from "./model/launch";
import { applyPlan } from "./model/plan";
import { freeSlug } from "./model/slug";
import { briefSchema } from "./pipeline/brief";
import { IDEAS } from "./pipeline/ideas";

const OWNER = "maya-nightly";
const LOOK_AGAIN_MS = 60_000;
const GIVE_UP_MS = 45 * 60_000;
const DAY_MS = 86_400_000;

export const start = internalMutation({
  args: {},
  handler: async (ctx) => {
    const names = Object.keys(IDEAS);
    const name = names[Math.floor(Date.now() / DAY_MS) % names.length];
    const appId = await ctx.db.insert("apps", { ownerId: OWNER, name, idea: IDEAS[name], slug: await freeSlug(ctx, `nightly-${name}`), status: "draft" });
    await launch(ctx, { appId, kind: "plan", request: IDEAS[name] });
    await ctx.scheduler.runAfter(LOOK_AGAIN_MS, internal.nightly.follow, { appId });
  },
});

async function record(ctx: MutationCtx, appId: Id<"apps">, idea: string, seconds: number, status: string, errors: string[]) {
  await ctx.db.insert("nightly", { day: new Date().toISOString().slice(0, 10), idea, seconds, status, errors });
  if (status !== "passed") console.error(`Nightly build of "${idea}" ${status}`, errors);
  await deleteApp(ctx, appId);
}

export const follow = internalMutation({
  args: { appId: v.id("apps") },
  handler: async (ctx, { appId }) => {
    const app = await ctx.db.get("apps", appId);
    const turn = await ctx.db.query("turns").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").first();
    if (!app || !turn) return;
    const age = Date.now() - app._creationTime;
    const seconds = Math.round(age / 1000);

    if (age > GIVE_UP_MS) return record(ctx, appId, app.name, seconds, "timed out", turn.errors);
    if (turn.status === "failed" || turn.status === "stopped") return record(ctx, appId, app.name, seconds, `${turn.kind} ${turn.status}`, turn.errors);
    if (turn.status === "done" && turn.kind !== "plan") return record(ctx, appId, app.name, seconds, "passed", []);
    if (turn.status === "done") {
      const brief = briefSchema.parse(JSON.parse(app.brief ?? "null"));
      const idea = app.name;
      await applyPlan(ctx, app, brief);
      await ctx.db.patch("apps", appId, { name: idea });
      await launch(ctx, { appId, kind: "build", request: app.idea });
    }
    await ctx.scheduler.runAfter(LOOK_AGAIN_MS, internal.nightly.follow, { appId });
  },
});
