// Puts an app back on its last good version after a turn that did not succeed.
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { writeFiles } from "./files";

export async function rollBack(ctx: MutationCtx, appId: Id<"apps">, without: "failed" | "draft") {
  const previous = await ctx.db.query("versions").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").first();
  if (previous) await writeFiles(ctx, appId, JSON.parse(previous.snapshot));
  await ctx.db.patch("apps", appId, { status: previous ? "ready" : without });
}
