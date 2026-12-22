// Who may open an app's saved data without signing in: holders of its private link.
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

export const holdsKey = (app: Doc<"apps">, key?: string) => !!app.accessKey && key === app.accessKey;

export async function visibility(ctx: QueryCtx, appId: Id<"apps">): Promise<"none" | "private" | "shared"> {
  const lists = await ctx.db.query("collections").withIndex("by_app_name", (q) => q.eq("appId", appId)).take(20);
  if (lists.length === 0) return "none";
  return lists.some((list) => list.publicRead || list.publicCreate) ? "shared" : "private";
}
