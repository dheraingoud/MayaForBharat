// Publishing a version, serving it by slug, and the owner's view of saved data.
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action, internalMutation, mutation, query, type MutationCtx } from "./_generated/server";
import { holdsKey, visibility } from "./model/access";
import { requireApp } from "./model/auth";
import { indianDay } from "./model/day";
import { fieldsOf } from "./model/fields";
import { readFiles, writeFiles } from "./model/files";
import { toItem } from "./model/records";
import { appBySlug, rename as renameApp } from "./model/slug";
import { briefSchema } from "./pipeline/brief";

const COVER_BYTES = 1_000_000;
const DAY_MS = 86_400_000;
const WEEK = 7;

async function clearProblems(ctx: MutationCtx, appId: Id<"apps">) {
  for (const problem of await ctx.db.query("problems").withIndex("by_app", (q) => q.eq("appId", appId)).take(50)) await ctx.db.delete("problems", problem._id);
}

export const publish = mutation({
  args: { appId: v.id("apps") },
  handler: async (ctx, { appId }) => {
    const app = await requireApp(ctx, appId);
    const latest = await ctx.db.query("versions").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").first();
    const turn = await ctx.db.query("turns").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").first();
    if (!latest || app.status !== "ready" || turn?.status === "running") throw new ConvexError("Finish building before publishing");
    const snapshot = JSON.stringify(await readFiles(ctx, appId));
    const versionId = snapshot === latest.snapshot ? latest._id : await ctx.db.insert("versions", { appId, note: "Published", snapshot });
    await ctx.db.patch("apps", appId, { publishedVersion: versionId });
    await clearProblems(ctx, appId);
    return app.slug;
  },
});

export const goLiveWith = mutation({
  args: { versionId: v.id("versions") },
  handler: async (ctx, { versionId }) => {
    const version = await ctx.db.get("versions", versionId);
    if (!version) throw new ConvexError("Version not found");
    const app = await requireApp(ctx, version.appId);
    const turn = await ctx.db.query("turns").withIndex("by_app", (q) => q.eq("appId", app._id)).order("desc").first();
    if (turn?.status === "running") throw new ConvexError("MAYA is still working. Stop it first");
    await writeFiles(ctx, app._id, JSON.parse(version.snapshot));
    await ctx.db.patch("apps", app._id, { status: "ready", publishedVersion: versionId });
    await clearProblems(ctx, app._id);
  },
});

export const rename = mutation({
  args: { appId: v.id("apps"), slug: v.string() },
  handler: async (ctx, { appId, slug }) => renameApp(ctx, await requireApp(ctx, appId), slug),
});

export const coverUpload = mutation({
  args: { appId: v.id("apps") },
  handler: async (ctx, { appId }) => {
    await requireApp(ctx, appId);
    return ctx.storage.generateUploadUrl();
  },
});

export const setCover = mutation({
  args: { appId: v.id("apps"), cover: v.id("_storage") },
  handler: async (ctx, { appId, cover }) => {
    const app = await requireApp(ctx, appId);
    const file = await ctx.db.system.get("_storage", cover);
    if (!file || file.contentType !== "image/jpeg" || file.size > COVER_BYTES || file._creationTime < Date.now() - 10 * 60_000) throw new ConvexError("That picture cannot be used");
    if (app.cover) await ctx.storage.delete(app.cover);
    await ctx.db.patch("apps", appId, { cover });
  },
});

export const visit = mutation({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const app = await appBySlug(ctx, slug);
    if (!app?.publishedVersion) return;
    const day = indianDay();
    const today = await ctx.db.query("visits").withIndex("by_app_day", (q) => q.eq("appId", app._id).eq("day", day)).unique();
    if (today) await ctx.db.patch("visits", today._id, { count: today.count + 1 });
    else await ctx.db.insert("visits", { appId: app._id, day, count: 1 });
  },
});

export const unpublish = mutation({
  args: { appId: v.id("apps") },
  handler: async (ctx, { appId }) => {
    await requireApp(ctx, appId);
    await ctx.db.patch("apps", appId, { publishedVersion: undefined });
  },
});

export const saveKey = internalMutation({
  args: { appId: v.id("apps"), key: v.string(), reset: v.boolean() },
  handler: async (ctx, { appId, key, reset }) => {
    const app = await requireApp(ctx, appId);
    if (app.accessKey && !reset) return app.accessKey;
    await ctx.db.patch("apps", appId, { accessKey: key });
    return key;
  },
});

export const privateKey = action({
  args: { appId: v.id("apps"), reset: v.optional(v.boolean()) },
  handler: async (ctx, { appId, reset = false }): Promise<string> => {
    const key = [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    return ctx.runMutation(internal.publish.saveKey, { appId, key, reset });
  },
});

export const bySlug = query({
  args: { slug: v.string(), key: v.optional(v.string()) },
  handler: async (ctx, { slug, key }) => {
    const app = await appBySlug(ctx, slug);
    const version = app?.publishedVersion && (await ctx.db.get("versions", app.publishedVersion));
    if (!app || !version) return null;
    const isPrivate = (await visibility(ctx, app._id)) === "private";
    if (isPrivate && !holdsKey(app, key)) return { locked: true as const, slug: app.slug };
    const brief = briefSchema.safeParse(JSON.parse(app.brief ?? "null")).data;
    const about = { summary: isPrivate ? "" : (brief?.summary ?? ""), language: brief?.language ?? "hi", theme: brief?.theme ?? "saffron", cover: app.cover && !isPrivate ? await ctx.storage.getUrl(app.cover) : null };
    return { locked: false as const, slug: app.slug, about, appId: app._id, name: app.name, versionId: version._id, files: JSON.parse(version.snapshot) as Record<string, string> };
  },
});

export const data = query({
  args: { appId: v.string() },
  handler: async (ctx, args) => {
    const appId = ctx.db.normalizeId("apps", args.appId);
    if (!appId) throw new ConvexError("App not found");
    const app = await requireApp(ctx, appId);
    const files = await readFiles(ctx, appId);
    const collections = await ctx.db.query("collections").withIndex("by_app_name", (q) => q.eq("appId", appId)).take(20);
    const week = Array.from({ length: WEEK }, (_, index) => indianDay(Date.now() - (WEEK - 1 - index) * DAY_MS));
    const visits = await ctx.db.query("visits").withIndex("by_app_day", (q) => q.eq("appId", appId).gte("day", week[0])).take(WEEK + 1);
    const versions = await ctx.db.query("versions").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").take(8);
    const problems = await ctx.db.query("problems").withIndex("by_app", (q) => q.eq("appId", appId)).take(10);
    return {
      app,
      week: week.map((day) => ({ day, count: visits.find((visit) => visit.day === day)?.count ?? 0 })),
      versions: versions.map(({ _id, note, _creationTime }) => ({ _id, note, _creationTime })),
      problems: problems.map(({ message, path, count }) => ({ message, path, count })),
      visibility: await visibility(ctx, appId),
      collections: await Promise.all(
        collections.map(async ({ name, publicRead, publicCreate, members }) => ({
          name,
          publicRead,
          publicCreate,
          members,
          fields: fieldsOf(files, name),
          items: await Promise.all((await ctx.db.query("records").withIndex("by_app_collection", (q) => q.eq("appId", appId).eq("collection", name)).order("desc").take(200)).map(async (record) => ({
            ...toItem(record),
            ...(members && { memberName: (record.memberId && (await ctx.db.get("members", record.memberId))?.name) ?? "" }),
          }))),
        })),
      ),
    };
  },
});
