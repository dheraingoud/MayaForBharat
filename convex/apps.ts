// Owner-facing app management.
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireApp, requireOwner } from "./model/auth";
import { deleteApp } from "./model/delete";
import { freeSlug } from "./model/slug";

export const create = mutation({
  args: { name: v.string(), idea: v.string() },
  handler: async (ctx, { name, idea }) => {
    const ownerId = await requireOwner(ctx);
    const title = name.trim().slice(0, 80);
    if (!title || idea.length > 4000) throw new ConvexError("Give the app a name and a shorter idea");
    return ctx.db.insert("apps", { ownerId, name: title, idea, slug: await freeSlug(ctx, title), status: "draft" });
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const ownerId = await requireOwner(ctx);
    return ctx.db.query("apps").withIndex("by_owner", (q) => q.eq("ownerId", ownerId)).order("desc").take(100);
  },
});

export const get = query({
  args: { appId: v.id("apps") },
  handler: (ctx, { appId }) => requireApp(ctx, appId),
});

export const remove = mutation({
  args: { appId: v.id("apps") },
  handler: async (ctx, { appId }) => {
    await requireApp(ctx, appId);
    await deleteApp(ctx, appId);
  },
});
