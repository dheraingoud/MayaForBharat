// Collections and records: owner functions plus the internals behind the public API.
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { holdsKey } from "./model/access";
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

const caller = { app: v.string(), key: v.optional(v.string()) };

async function openApp(ctx: QueryCtx, id: string, key?: string) {
  const appId = ctx.db.normalizeId("apps", id);
  const app = appId && (await ctx.db.get("apps", appId));
  return app ? { app, appId, full: holdsKey(app, key) } : null;
}

async function alertOwner(ctx: MutationCtx, app: Doc<"apps">, collection: string) {
  if (Date.now() - (app.alertedAt ?? 0) < LIMITS.alertEveryMs) return;
  const device = await ctx.db.query("devices").withIndex("by_owner", (q) => q.eq("ownerId", app.ownerId)).first();
  if (!device) return;
  await ctx.db.patch("apps", app._id, { alertedAt: Date.now() });
  await ctx.scheduler.runAfter(0, internal.push.send, { ownerId: app.ownerId, appId: app._id, title: app.name, body: `New: ${collection}` });
}

async function answer(work: () => Promise<{ status: number; body: object }>) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ConvexError) return outcome(400, { error: error.data });
    throw error;
  }
}

export const publicList = internalQuery({
  args: { ...caller, collection: v.string() },
  handler: async (ctx, { app, key, collection }) => {
    const target = await openApp(ctx, app, key);
    if (!target) return outcome(404, { error: "App not found" });
    const publicRead = !!(await rules(ctx, target.appId, collection))?.publicRead;
    if (!target.full && !publicRead) return outcome(403, { error: "This list is private" });
    const items = target.full
      ? (await rows(ctx, target.appId, collection).order("desc").take(LIMITS.fullList)).reverse()
      : await rows(ctx, target.appId, collection).take(500);
    return outcome(200, { items: items.map(toItem), publicRead });
  },
});

export const publicCreate = internalMutation({
  args: { ...caller, collection: v.string(), data: v.any() },
  handler: async (ctx, { app, key, collection, data }) => {
    const target = await openApp(ctx, app, key);
    if (!target) return outcome(404, { error: "App not found" });
    if (!COLLECTION.test(collection)) return outcome(403, { error: "This list does not accept entries" });
    if (!target.full) {
      if (!(await rules(ctx, target.appId, collection))?.publicCreate) return outcome(403, { error: "This list does not accept entries" });
      const recent = await rows(ctx, target.appId, collection).order("desc").take(LIMITS.publicPerMinute);
      const busy = recent.length === LIMITS.publicPerMinute && recent.at(-1)!._creationTime > Date.now() - 60_000;
      if (busy) return outcome(429, { error: "Too many requests. Try again in a minute" });
    }
    return answer(async () => {
      const item = await insert(ctx, target.appId, collection, cleanRecord(data));
      if (!target.full) await alertOwner(ctx, target.app, collection);
      return outcome(201, { item });
    });
  },
});

export const keyChange = internalMutation({
  args: { ...caller, id: v.string(), patch: v.optional(v.any()) },
  handler: async (ctx, { app, key, id, patch }) => {
    const target = await openApp(ctx, app, key);
    if (!target?.full) return outcome(403, { error: "Open the private link to change this" });
    const recordId = ctx.db.normalizeId("records", id);
    const record = recordId && (await ctx.db.get("records", recordId));
    if (!record || record.appId !== target.appId) return outcome(404, { error: "Entry not found" });
    if (patch === undefined) {
      await ctx.db.delete("records", record._id);
      return outcome(200, {});
    }
    return answer(async () => {
      await ctx.db.patch("records", record._id, { data: cleanRecord({ ...record.data, ...cleanRecord(patch) }) });
      return outcome(200, {});
    });
  },
});
