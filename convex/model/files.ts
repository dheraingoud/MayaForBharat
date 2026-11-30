// Reading and replacing an app's files and version snapshots.
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export type Files = Record<string, string>;

const stored = (ctx: QueryCtx, appId: Id<"apps">) =>
  ctx.db.query("files").withIndex("by_app_path", (q) => q.eq("appId", appId)).take(60);

export async function readFiles(ctx: QueryCtx, appId: Id<"apps">): Promise<Files> {
  return Object.fromEntries((await stored(ctx, appId)).map((file) => [file.path, file.content]));
}

export async function writeFiles(ctx: MutationCtx, appId: Id<"apps">, files: Files) {
  const existing = new Map((await stored(ctx, appId)).map((file) => [file.path, file]));
  for (const [path, content] of Object.entries(files)) {
    const file = existing.get(path);
    if (!file) await ctx.db.insert("files", { appId, path, content });
    else if (file.content !== content) await ctx.db.patch("files", file._id, { content });
    existing.delete(path);
  }
  for (const file of existing.values()) await ctx.db.delete("files", file._id);
}
