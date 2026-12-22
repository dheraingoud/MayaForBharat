// Photos added by people holding an app's private link.
import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { holdsKey } from "./model/access";

export const PHOTO = { types: ["image/jpeg", "image/png", "image/webp"], bytes: 1_000_000, perApp: 200 };

export const refusal = internalQuery({
  args: { app: v.string(), key: v.optional(v.string()) },
  handler: async (ctx, { app: id, key }) => {
    const appId = ctx.db.normalizeId("apps", id);
    const app = appId && (await ctx.db.get("apps", appId));
    if (!app || !holdsKey(app, key)) return { status: 403, error: "Open the private link to add photos" };
    const saved = await ctx.db.query("photos").withIndex("by_app", (q) => q.eq("appId", appId)).take(PHOTO.perApp);
    return saved.length === PHOTO.perApp ? { status: 400, error: "This app has no room for more photos" } : null;
  },
});

export const keep = internalMutation({
  args: { app: v.id("apps"), storageId: v.id("_storage") },
  handler: async (ctx, { app, storageId }) => {
    await ctx.db.insert("photos", { appId: app, storageId });
    return ctx.storage.getUrl(storageId);
  },
});
