// Owner-facing app management.
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireApp, requireOwner } from "./model/auth";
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
    const records = await ctx.db.query("records").withIndex("by_app_collection", (q) => q.eq("appId", appId)).take(4000);
    const collections = await ctx.db.query("collections").withIndex("by_app_name", (q) => q.eq("appId", appId)).collect();
    for (const record of records) await ctx.db.delete("records", record._id);
    for (const collection of collections) await ctx.db.delete("collections", collection._id);
    const owned = [
      ...(await ctx.db.query("files").withIndex("by_app_path", (q) => q.eq("appId", appId)).take(100)),
      ...(await ctx.db.query("turns").withIndex("by_app", (q) => q.eq("appId", appId)).take(500)),
      ...(await ctx.db.query("messages").withIndex("by_app", (q) => q.eq("appId", appId)).take(500)),
      ...(await ctx.db.query("versions").withIndex("by_app", (q) => q.eq("appId", appId)).take(100)),
    ];
    for (const row of owned) await ctx.db.delete(row._id);
    await ctx.db.delete("apps", appId);
  },
});
