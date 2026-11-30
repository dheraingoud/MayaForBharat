// Who is calling. MAYA_DEV_OWNER stands in for sign-in on local deployments only.
import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

export async function requireOwner(ctx: QueryCtx): Promise<string> {
  const identity = await ctx.auth.getUserIdentity();
  const owner = identity?.subject ?? process.env.MAYA_DEV_OWNER;
  if (!owner) throw new ConvexError("Sign in to continue");
  return owner;
}

export async function requireApp(ctx: QueryCtx, appId: Id<"apps">) {
  const ownerId = await requireOwner(ctx);
  const app = await ctx.db.get("apps", appId);
  if (!app || app.ownerId !== ownerId) throw new ConvexError("App not found");
  return app;
}
