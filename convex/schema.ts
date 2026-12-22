// Database tables for MAYA apps and the data their visitors create.
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const appStatus = v.union(v.literal("draft"), v.literal("building"), v.literal("ready"), v.literal("failed"));

export const turnKind = v.union(v.literal("plan"), v.literal("build"), v.literal("edit"), v.literal("fix"), v.literal("review"));
export const turnStatus = v.union(v.literal("running"), v.literal("done"), v.literal("failed"), v.literal("stopped"));

export const memberMode = v.optional(v.union(v.literal("own"), v.literal("read"), v.literal("shared")));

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
    waiting: v.optional(v.boolean()),
  })
    .index("by_app", ["appId"])
    .index("by_status", ["status", "lastProgressAt"]),
  messages: defineTable({ appId: v.id("apps"), role: v.union(v.literal("owner"), v.literal("maya")), text: v.string() }).index("by_app", ["appId"]),
  versions: defineTable({ appId: v.id("apps"), note: v.string(), snapshot: v.string() }).index("by_app", ["appId"]),
  devices: defineTable({ ownerId: v.string(), endpoint: v.string(), p256dh: v.string(), auth: v.string() }).index("by_owner", ["ownerId"]).index("by_endpoint", ["endpoint"]),
  members: defineTable({
    appId: v.id("apps"),
    userId: v.string(),
    name: v.string(),
    email: v.optional(v.string()),
    status: v.union(v.literal("active"), v.literal("waiting"), v.literal("removed")),
  })
    .index("by_app", ["appId"])
    .index("by_app_user", ["appId", "userId"]),
  sessions: defineTable({ appId: v.id("apps"), memberId: v.id("members"), token: v.string(), expiresAt: v.number() })
    .index("by_token", ["token"])
    .index("by_member", ["memberId"])
    .index("by_app", ["appId"]),
  links: defineTable({ slug: v.string(), appId: v.id("apps") }).index("by_slug", ["slug"]).index("by_app", ["appId"]),
  visits: defineTable({ appId: v.id("apps"), day: v.string(), count: v.number() }).index("by_app_day", ["appId", "day"]),
  problems: defineTable({ appId: v.id("apps"), message: v.string(), path: v.string(), count: v.number(), lastAt: v.number() }).index("by_app", ["appId"]),
  nightly: defineTable({ day: v.string(), idea: v.string(), status: v.string(), seconds: v.number(), errors: v.array(v.string()) }).index("by_day", ["day"]),
  photos: defineTable({ appId: v.id("apps"), storageId: v.id("_storage") }).index("by_app", ["appId"]),
  usage: defineTable({ ownerId: v.string(), day: v.string(), kind: v.string(), count: v.number() }).index("by_owner_day", ["ownerId", "day", "kind"]),
  apps: defineTable({
    ownerId: v.string(),
    name: v.string(),
    slug: v.string(),
    idea: v.string(),
    status: appStatus,
    brief: v.optional(v.string()),
    publishedVersion: v.optional(v.id("versions")),
    accessKey: v.optional(v.string()),
    alertedAt: v.optional(v.number()),
    cover: v.optional(v.id("_storage")),
    askFirst: v.optional(v.boolean()),
  })
    .index("by_owner", ["ownerId"])
    .index("by_slug", ["slug"]),
  collections: defineTable({
    appId: v.id("apps"),
    name: v.string(),
    publicRead: v.boolean(),
    publicCreate: v.boolean(),
    members: memberMode,
  }).index("by_app_name", ["appId", "name"]),
  records: defineTable({
    appId: v.id("apps"),
    collection: v.string(),
    data: v.record(v.string(), v.union(v.string(), v.number(), v.boolean(), v.null())),
    memberId: v.optional(v.id("members")),
  })
    .index("by_app_collection", ["appId", "collection"])
    .index("by_member", ["memberId", "collection"]),
});
