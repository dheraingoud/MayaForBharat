// URL-safe unique names for published apps.
import type { MutationCtx } from "../_generated/server";

const RESERVED = new Set(["build", "dashboard", "kit", "api", "p", "sign-in", "sign-up"]);

export async function freeSlug(ctx: MutationCtx, name: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || `dukaan-${Math.random().toString(36).slice(2, 6)}`;
  let slug = RESERVED.has(base) ? `${base}-app` : base;
  while (await ctx.db.query("apps").withIndex("by_slug", (q) => q.eq("slug", slug)).first()) {
    slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
  }
  return slug;
}
