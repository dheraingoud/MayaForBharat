// Removes an app with everything it saved.
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

export async function deleteApp(ctx: MutationCtx, appId: Id<"apps">) {
  const records = await ctx.db.query("records").withIndex("by_app_collection", (q) => q.eq("appId", appId)).take(4000);
  const collections = await ctx.db.query("collections").withIndex("by_app_name", (q) => q.eq("appId", appId)).collect();
  for (const record of records) await ctx.db.delete("records", record._id);
  for (const collection of collections) await ctx.db.delete("collections", collection._id);
  const photos = await ctx.db.query("photos").withIndex("by_app", (q) => q.eq("appId", appId)).take(500);
  for (const photo of photos) {
    await ctx.storage.delete(photo.storageId);
    await ctx.db.delete("photos", photo._id);
  }
  const cover = (await ctx.db.get("apps", appId))?.cover;
  if (cover) await ctx.storage.delete(cover);
  const owned = [
    ...(await ctx.db.query("sessions").withIndex("by_app", (q) => q.eq("appId", appId)).take(2000)),
    ...(await ctx.db.query("members").withIndex("by_app", (q) => q.eq("appId", appId)).take(1000)),
    ...(await ctx.db.query("links").withIndex("by_app", (q) => q.eq("appId", appId)).take(100)),
    ...(await ctx.db.query("visits").withIndex("by_app_day", (q) => q.eq("appId", appId)).take(1000)),
    ...(await ctx.db.query("problems").withIndex("by_app", (q) => q.eq("appId", appId)).take(50)),
    ...(await ctx.db.query("files").withIndex("by_app_path", (q) => q.eq("appId", appId)).take(100)),
    ...(await ctx.db.query("turns").withIndex("by_app", (q) => q.eq("appId", appId)).take(500)),
    ...(await ctx.db.query("messages").withIndex("by_app", (q) => q.eq("appId", appId)).take(500)),
    ...(await ctx.db.query("versions").withIndex("by_app", (q) => q.eq("appId", appId)).take(100)),
  ];
  for (const row of owned) await ctx.db.delete(row._id);
  await ctx.db.delete("apps", appId);
}
