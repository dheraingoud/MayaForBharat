// Publishing a version, serving it by slug, and the owner's view of saved data.
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireApp } from "./model/auth";
import { toItem } from "./model/records";

export const publish = mutation({
  args: { appId: v.id("apps") },
  handler: async (ctx, { appId }) => {
    const app = await requireApp(ctx, appId);
    const latest = await ctx.db.query("versions").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").first();
    const turn = await ctx.db.query("turns").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").first();
    if (!latest || app.status !== "ready" || turn?.status === "running") throw new ConvexError("Finish building before publishing");
    const files = await ctx.db.query("files").withIndex("by_app_path", (q) => q.eq("appId", appId)).take(60);
    const snapshot = JSON.stringify(Object.fromEntries(files.map((file) => [file.path, file.content])));
    const versionId = snapshot === latest.snapshot ? latest._id : await ctx.db.insert("versions", { appId, note: "Published", snapshot });
    await ctx.db.patch("apps", appId, { publishedVersion: versionId });
    return app.slug;
  },
});

export const unpublish = mutation({
  args: { appId: v.id("apps") },
  handler: async (ctx, { appId }) => {
    await requireApp(ctx, appId);
    await ctx.db.patch("apps", appId, { publishedVersion: undefined });
  },
});

export const bySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const app = await ctx.db.query("apps").withIndex("by_slug", (q) => q.eq("slug", slug)).unique();
    const version = app?.publishedVersion && (await ctx.db.get("versions", app.publishedVersion));
    if (!app || !version) return null;
    return { appId: app._id, name: app.name, versionId: version._id, files: JSON.parse(version.snapshot) as Record<string, string> };
  },
});

export const data = query({
  args: { appId: v.string() },
  handler: async (ctx, args) => {
    const appId = ctx.db.normalizeId("apps", args.appId);
    if (!appId) throw new ConvexError("App not found");
    const app = await requireApp(ctx, appId);
    const collections = await ctx.db.query("collections").withIndex("by_app_name", (q) => q.eq("appId", appId)).take(20);
    return {
      app,
      collections: await Promise.all(
        collections.map(async ({ name, publicRead, publicCreate }) => ({
          name,
          publicRead,
          publicCreate,
          items: (await ctx.db.query("records").withIndex("by_app_collection", (q) => q.eq("appId", appId).eq("collection", name)).order("desc").take(200)).map(toItem),
        })),
      ),
    };
  },
});
