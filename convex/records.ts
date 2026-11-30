// Collections and records: owner functions plus the internals behind the public API.
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { requireApp } from "./model/auth";
import { cleanRecord, COLLECTION, LIMITS, toItem, type RecordData } from "./model/records";

const target = { appId: v.id("apps"), collection: v.string() };

const rules = (ctx: QueryCtx, appId: Id<"apps">, name: string) =>
  ctx.db.query("collections").withIndex("by_app_name", (q) => q.eq("appId", appId).eq("name", name)).unique();

const rows = (ctx: QueryCtx, appId: Id<"apps">, collection: string) =>
  ctx.db.query("records").withIndex("by_app_collection", (q) => q.eq("appId", appId).eq("collection", collection));

async function insert(ctx: MutationCtx, appId: Id<"apps">, collection: string, data: RecordData) {
  const existing = await rows(ctx, appId, collection).take(LIMITS.perCollection);
  if (existing.length >= LIMITS.perCollection) throw new ConvexError("This list is full");
  const id = await ctx.db.insert("records", { appId, collection, data });
  return toItem((await ctx.db.get("records", id))!);
}

async function ownedRecord(ctx: MutationCtx, recordId: Id<"records">) {
  const record = await ctx.db.get("records", recordId);
  if (!record) throw new ConvexError("Record not found");
  await requireApp(ctx, record.appId);
  return record;
}

export const defineCollection = mutation({
  args: { appId: v.id("apps"), name: v.string(), publicRead: v.boolean(), publicCreate: v.boolean() },
  handler: async (ctx, args) => {
    await requireApp(ctx, args.appId);
    if (!COLLECTION.test(args.name)) throw new ConvexError("Collection names are lowercase words");
    const existing = await rules(ctx, args.appId, args.name);
    if (existing) await ctx.db.patch("collections", existing._id, args);
    else await ctx.db.insert("collections", args);
  },
});

export const list = query({
  args: target,
  handler: async (ctx, { appId, collection }) => {
    await requireApp(ctx, appId);
    return (await rows(ctx, appId, collection).order("desc").take(500)).map(toItem);
  },
});

export const add = mutation({
  args: { ...target, data: v.any() },
  handler: async (ctx, { appId, collection, data }) => {
    await requireApp(ctx, appId);
    if (!COLLECTION.test(collection)) throw new ConvexError("Collection names are lowercase words");
    return insert(ctx, appId, collection, cleanRecord(data));
  },
});

export const update = mutation({
  args: { recordId: v.id("records"), patch: v.any() },
  handler: async (ctx, { recordId, patch }) => {
    const record = await ownedRecord(ctx, recordId);
    await ctx.db.patch("records", recordId, { data: cleanRecord({ ...record.data, ...cleanRecord(patch) }) });
  },
});

export const remove = mutation({
  args: { recordId: v.id("records") },
  handler: async (ctx, { recordId }) => {
    await ownedRecord(ctx, recordId);
    await ctx.db.delete("records", recordId);
  },
});

const outcome = (status: number, body: object) => ({ status, body });

export const publicList = internalQuery({
  args: { app: v.string(), collection: v.string() },
  handler: async (ctx, { app, collection }) => {
    const appId = ctx.db.normalizeId("apps", app);
    if (!appId || !(await ctx.db.get("apps", appId))) return outcome(404, { error: "App not found" });
    if (!(await rules(ctx, appId, collection))?.publicRead) return outcome(403, { error: "This list is private" });
    return outcome(200, { items: (await rows(ctx, appId, collection).take(500)).map(toItem) });
  },
});

export const publicCreate = internalMutation({
  args: { app: v.string(), collection: v.string(), data: v.any() },
  handler: async (ctx, { app, collection, data }) => {
    const appId = ctx.db.normalizeId("apps", app);
    if (!appId || !(await ctx.db.get("apps", appId))) return outcome(404, { error: "App not found" });
    if (!(await rules(ctx, appId, collection))?.publicCreate) return outcome(403, { error: "This list does not accept entries" });
    const recent = await rows(ctx, appId, collection).order("desc").take(LIMITS.publicPerMinute);
    const busy = recent.length === LIMITS.publicPerMinute && recent.at(-1)!._creationTime > Date.now() - 60_000;
    if (busy) return outcome(429, { error: "Too many requests. Try again in a minute" });
    try {
      return outcome(201, { item: await insert(ctx, appId, collection, cleanRecord(data)) });
    } catch (error) {
      if (error instanceof ConvexError) return outcome(400, { error: error.data });
      throw error;
    }
  },
});
