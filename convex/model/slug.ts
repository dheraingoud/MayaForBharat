// URL-safe unique names for published apps, including names an app used before.
import { ConvexError } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

const RESERVED = new Set(["build", "dashboard", "kit", "api", "p", "sign-in", "sign-up", "admin", "maya"]);
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export async function appBySlug(ctx: QueryCtx, slug: string) {
  const app = await ctx.db.query("apps").withIndex("by_slug", (q) => q.eq("slug", slug)).unique();
  if (app) return app;
  const old = await ctx.db.query("links").withIndex("by_slug", (q) => q.eq("slug", slug)).unique();
  return old && ctx.db.get("apps", old.appId);
}

export async function freeSlug(ctx: MutationCtx, name: string, own?: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || `app-${Math.random().toString(36).slice(2, 6)}`;
  let slug = RESERVED.has(base) ? `${base}-app` : base;
  while (slug !== own && (await appBySlug(ctx, slug))) {
    slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
  }
  return slug;
}

export async function rename(ctx: MutationCtx, app: Doc<"apps">, wanted: string) {
  const slug = wanted.trim().toLowerCase();
  if (slug === app.slug) return slug;
  if (slug.length < 3 || slug.length > 40 || !SLUG.test(slug)) throw new ConvexError("3-40 छोटे English अक्षर, अंक या - इस्तेमाल करें। · Use 3 to 40 small letters, numbers or -");
  const holder = await appBySlug(ctx, slug);
  if (RESERVED.has(slug) || (holder && holder._id !== app._id)) throw new ConvexError("यह नाम लिया जा चुका है। · That name is taken");
  const back = await ctx.db.query("links").withIndex("by_slug", (q) => q.eq("slug", slug)).unique();
  if (back) await ctx.db.delete("links", back._id);
  if (app.publishedVersion) await ctx.db.insert("links", { slug: app.slug, appId: app._id });
  await ctx.db.patch("apps", app._id, { slug });
  return slug;
}
