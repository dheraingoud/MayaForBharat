// Turns an approved plan into the app's name, address and saved lists.
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { freeSlug } from "./slug";

type Plan = { name: string; collections: { name: string; publicRead: boolean; publicCreate: boolean; members?: "own" | "read" | "shared" }[] };

export async function applyPlan(ctx: MutationCtx, app: Doc<"apps">, brief: Plan) {
  const appId = app._id;
  const name = brief.name.trim().slice(0, 60) || app.name;
  const slug = app.publishedVersion || name === app.name ? app.slug : await freeSlug(ctx, name, app.slug);
  await ctx.db.patch("apps", appId, { name, slug, brief: JSON.stringify(brief), status: "building", askFirst: brief.collections.some((list) => list.members === "read" || list.members === "shared") });
  const existing = await ctx.db.query("collections").withIndex("by_app_name", (q) => q.eq("appId", appId)).collect();
  for (const collection of existing) await ctx.db.delete("collections", collection._id);
  for (const collection of brief.collections) await ctx.db.insert("collections", { appId, ...collection });
}
