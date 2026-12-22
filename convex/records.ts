// Collections and records: owner functions plus the internals behind the public API.
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { holdsKey, memberFor } from "./model/access";
import { requireApp } from "./model/auth";
import { cleanRecord, COLLECTION, LIMITS, toItem, type RecordData } from "./model/records";
import { memberMode } from "./schema";

const target = { appId: v.id("apps"), collection: v.string() };

const rules = (ctx: QueryCtx, appId: Id<"apps">, name: string) =>
  ctx.db.query("collections").withIndex("by_app_name", (q) => q.eq("appId", appId).eq("name", name)).unique();

const rows = (ctx: QueryCtx, appId: Id<"apps">, collection: string) =>
  ctx.db.query("records").withIndex("by_app_collection", (q) => q.eq("appId", appId).eq("collection", collection));

async function insert(ctx: MutationCtx, appId: Id<"apps">, collection: string, data: RecordData, memberId?: Id<"members">) {
  const existing = await rows(ctx, appId, collection).take(LIMITS.perCollection);
  if (existing.length >= LIMITS.perCollection) throw new ConvexError("This list is full");
  const id = await ctx.db.insert("records", { appId, collection, data, ...(memberId && { memberId }) });
  return toItem((await ctx.db.get("records", id))!);
}

async function ownedRecord(ctx: MutationCtx, recordId: Id<"records">) {
  const record = await ctx.db.get("records", recordId);
  if (!record) throw new ConvexError("Record not found");
  await requireApp(ctx, record.appId);
  return record;
}

export const defineCollection = mutation({
  args: { appId: v.id("apps"), name: v.string(), publicRead: v.boolean(), publicCreate: v.boolean(), members: memberMode },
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
  if (!app) return null;
  const full = holdsKey(app, key);
  return { app, appId, full, member: full ? null : await memberFor(ctx, appId, key) };
}

const WRITES = new Set(["own", "shared"]);
const SIGN_IN = "Sign in to continue";
const WANTS_ALERT = /order|book|request|enquir|appoint|message/;

const firstName = (name: string) => name.split(" ")[0];

async function withNames(ctx: QueryCtx, records: Doc<"records">[], me: Id<"members"> | undefined, full: boolean) {
  const ids = [...new Set(records.flatMap((record) => record.memberId ?? []))];
  const names = new Map(await Promise.all(ids.map(async (id) => [id, (await ctx.db.get("members", id))?.name ?? ""] as const)));
  return records.map((record) => {
    const name = names.get(record.memberId!) ?? "";
    return { ...toItem(record), mine: full || (!!me && record.memberId === me), memberName: full ? name : firstName(name) };
  });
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
    const { appId, full, member } = target;
    const rule = await rules(ctx, appId, collection);
    const mode = rule?.members;
    const publicRead = !!rule?.publicRead;
    const canEdit = full || (!!member && WRITES.has(mode ?? ""));
    const found = (items: object[]) => outcome(200, { items, publicRead, canEdit });

    if (full || publicRead || (member && (mode === "read" || mode === "shared"))) {
      const seen = full || mode
        ? (await rows(ctx, appId, collection).order("desc").take(LIMITS.fullList)).reverse()
        : await rows(ctx, appId, collection).take(500);
      return found(mode ? await withNames(ctx, seen, member?._id, full) : seen.map(toItem));
    }
    if (!mode) return outcome(403, { error: "This list is private" });
    if (!member) return outcome(401, { error: SIGN_IN });
    const own = await ctx.db.query("records").withIndex("by_member", (q) => q.eq("memberId", member._id).eq("collection", collection)).take(LIMITS.perMember);
    return found(own.map((record) => ({ ...toItem(record), mine: true })));
  },
});

export const publicCreate = internalMutation({
  args: { ...caller, collection: v.string(), data: v.any() },
  handler: async (ctx, { app, key, collection, data }) => {
    const target = await openApp(ctx, app, key);
    if (!target) return outcome(404, { error: "App not found" });
    const { appId, full, member } = target;
    const closed = outcome(403, { error: "This list does not accept entries" });
    if (!COLLECTION.test(collection)) return closed;

    if (!full) {
      const rule = await rules(ctx, appId, collection);
      const asMember = member && WRITES.has(rule?.members ?? "");
      if (!rule?.publicCreate && !asMember) return rule?.members && !member ? outcome(401, { error: SIGN_IN }) : closed;
      const recent = asMember
        ? await ctx.db.query("records").withIndex("by_member", (q) => q.eq("memberId", member._id).eq("collection", collection)).order("desc").take(LIMITS.perMember)
        : await rows(ctx, appId, collection).order("desc").take(LIMITS.publicPerMinute);
      if (asMember && recent.length === LIMITS.perMember) return outcome(400, { error: "This list is full" });
      const oldest = recent[LIMITS.publicPerMinute - 1];
      if (oldest && oldest._creationTime > Date.now() - 60_000) return outcome(429, { error: "Too many requests. Try again in a minute" });
      return answer(async () => {
        const item = await insert(ctx, appId, collection, cleanRecord(data), asMember ? member._id : undefined);
        if (rule?.publicCreate || WANTS_ALERT.test(collection)) await alertOwner(ctx, target.app, collection);
        return outcome(201, { item: { ...item, ...(asMember && { mine: true, memberName: firstName(member.name) }) } });
      });
    }
    return answer(async () => outcome(201, { item: await insert(ctx, appId, collection, cleanRecord(data)) }));
  },
});

export const keyChange = internalMutation({
  args: { ...caller, id: v.string(), patch: v.optional(v.any()) },
  handler: async (ctx, { app, key, id, patch }) => {
    const target = await openApp(ctx, app, key);
    if (!target?.full && !target?.member) return outcome(403, { error: "Open the private link to change this" });
    const recordId = ctx.db.normalizeId("records", id);
    const record = recordId && (await ctx.db.get("records", recordId));
    const mine = record && record.appId === target.appId && (target.full
      || (record.memberId === target.member!._id && WRITES.has((await rules(ctx, target.appId, record.collection))?.members ?? "")));
    if (!mine) return outcome(404, { error: "Entry not found" });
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
