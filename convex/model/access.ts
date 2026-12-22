// Who is asking for an app's data: the holder of its private link, a signed-in member or a visitor.
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

export const holdsKey = (app: Doc<"apps">, key?: string) => !!app.accessKey && key === app.accessKey;

const appLists = (ctx: QueryCtx, appId: Id<"apps">) => ctx.db.query("collections").withIndex("by_app_name", (q) => q.eq("appId", appId)).take(20);

export const hasMembers = async (ctx: QueryCtx, appId: Id<"apps">) => (await appLists(ctx, appId)).some((list) => list.members);

export async function visibility(ctx: QueryCtx, appId: Id<"apps">): Promise<"none" | "private" | "shared"> {
  const lists = await appLists(ctx, appId);
  if (lists.length === 0) return "none";
  return lists.some((list) => list.publicRead || list.publicCreate || list.members) ? "shared" : "private";
}

export async function memberFor(ctx: QueryCtx, appId: Id<"apps">, token?: string) {
  if (!token) return null;
  const session = await ctx.db.query("sessions").withIndex("by_token", (q) => q.eq("token", token)).unique();
  if (!session || session.appId !== appId || session.expiresAt < Date.now()) return null;
  const member = await ctx.db.get("members", session.memberId);
  return member?.status === "active" ? member : null;
}
