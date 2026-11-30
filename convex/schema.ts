// Database tables for MAYA apps and the data their visitors create.
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const appStatus = v.union(v.literal("draft"), v.literal("building"), v.literal("ready"), v.literal("failed"));

export const turnKind = v.union(v.literal("plan"), v.literal("build"), v.literal("edit"), v.literal("fix"), v.literal("review"));
export const turnStatus = v.union(v.literal("running"), v.literal("done"), v.literal("failed"), v.literal("stopped"));

export default defineSchema({
  files: defineTable({ appId: v.id("apps"), path: v.string(), content: v.string() }).index("by_app_path", ["appId", "path"]),
  turns: defineTable({
    appId: v.id("apps"),
    kind: turnKind,
    request: v.string(),
    status: turnStatus,
    events: v.array(v.object({ type: v.string(), text: v.string() })),
    errors: v.array(v.string()),
    stopRequested: v.boolean(),
    reviewed: v.optional(v.boolean()),
    stage: v.optional(v.literal("check")),
    summary: v.optional(v.string()),
    calls: v.optional(v.number()),
    lastProgressAt: v.number(),
  })
    .index("by_app", ["appId"])
    .index("by_status", ["status", "lastProgressAt"]),
  messages: defineTable({ appId: v.id("apps"), role: v.union(v.literal("owner"), v.literal("maya")), text: v.string() }).index("by_app", ["appId"]),
  versions: defineTable({ appId: v.id("apps"), note: v.string(), snapshot: v.string() }).index("by_app", ["appId"]),
  apps: defineTable({
    ownerId: v.string(),
    name: v.string(),
    slug: v.string(),
    idea: v.string(),
    status: appStatus,
    brief: v.optional(v.string()),
    publishedVersion: v.optional(v.id("versions")),
  })
    .index("by_owner", ["ownerId"])
    .index("by_slug", ["slug"]),
  collections: defineTable({
    appId: v.id("apps"),
    name: v.string(),
    publicRead: v.boolean(),
    publicCreate: v.boolean(),
  }).index("by_app_name", ["appId", "name"]),
  records: defineTable({
    appId: v.id("apps"),
    collection: v.string(),
    data: v.record(v.string(), v.union(v.string(), v.number(), v.boolean(), v.null())),
  }).index("by_app_collection", ["appId", "collection"]),
});
