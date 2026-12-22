// People who sign in to an app: joining through MAYA, their sessions, and the owner's control over them.
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action, internalMutation, internalQuery, mutation, query, type MutationCtx } from "./_generated/server";
import { hasMembers, memberFor } from "./model/access";
import { requireApp } from "./model/auth";
import { appBySlug } from "./model/slug";

const SESSION_MS = 90 * 86_400_000;
const DEVICES = 10;
const MAX_MEMBERS = 1000;

const person = async (ctx: MutationCtx) => {
  const identity = await ctx.auth.getUserIdentity();
  const userId = identity?.subject ?? process.env.MAYA_DEV_OWNER;
  if (!userId) throw new ConvexError("Sign in to continue");
  return { userId, name: (identity?.name?.trim() || identity?.email?.split("@")[0] || "Member").slice(0, 80), email: identity?.email };
};

async function endSessions(ctx: MutationCtx, memberId: Id<"members">) {
  for (const session of await ctx.db.query("sessions").withIndex("by_member", (q) => q.eq("memberId", memberId)).take(DEVICES + 1)) await ctx.db.delete("sessions", session._id);
}

export const door = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const app = await appBySlug(ctx, slug);
    if (!app?.publishedVersion || !(await hasMembers(ctx, app._id))) return null;
    const userId = (await ctx.auth.getUserIdentity())?.subject ?? process.env.MAYA_DEV_OWNER;
    const member = userId ? await ctx.db.query("members").withIndex("by_app_user", (q) => q.eq("appId", app._id).eq("userId", userId)).unique() : null;
    return { name: app.name, slug: app.slug, signedIn: !!userId, status: member?.status ?? ("new" as const) };
  },
});

export const enter = internalMutation({
  args: { slug: v.string(), token: v.string() },
  handler: async (ctx, { slug, token }) => {
    const { userId, name, email } = await person(ctx);
    const app = await appBySlug(ctx, slug);
    if (!app?.publishedVersion || !(await hasMembers(ctx, app._id))) throw new ConvexError("App not found");
    const known = await ctx.db.query("members").withIndex("by_app_user", (q) => q.eq("appId", app._id).eq("userId", userId)).unique();
    const memberId = known?._id ?? (await admit());
    async function admit() {
      const all = await ctx.db.query("members").withIndex("by_app", (q) => q.eq("appId", app!._id)).take(MAX_MEMBERS);
      if (all.length === MAX_MEMBERS) throw new ConvexError("This app is full");
      if (app!.askFirst) await ctx.scheduler.runAfter(0, internal.push.send, { ownerId: app!.ownerId, appId: app!._id, title: app!.name, body: "कोई जुड़ना चाहता है · Someone wants to join" });
      return ctx.db.insert("members", { appId: app!._id, userId, name, email, status: app!.askFirst ? "waiting" : "active" });
    }
    const member = (await ctx.db.get("members", memberId))!;
    if (member.name !== name || member.email !== email) await ctx.db.patch("members", memberId, { name, email });
    if (member.status !== "active") return { status: member.status, slug: app.slug };
    const sessions = await ctx.db.query("sessions").withIndex("by_member", (q) => q.eq("memberId", memberId)).take(DEVICES);
    if (sessions.length === DEVICES) await ctx.db.delete("sessions", sessions[0]._id);
    await ctx.db.insert("sessions", { appId: app._id, memberId, token, expiresAt: Date.now() + SESSION_MS });
    return { status: member.status, slug: app.slug, token };
  },
});

type Entry = { status: "active" | "waiting" | "removed"; slug: string; token?: string };

export const join = action({
  args: { slug: v.string() },
  handler: async (ctx, { slug }): Promise<Entry> => {
    const token = `m_${[...crypto.getRandomValues(new Uint8Array(24))].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
    return ctx.runMutation(internal.members.enter, { slug, token });
  },
});

export const me = internalQuery({
  args: { app: v.string(), key: v.optional(v.string()) },
  handler: async (ctx, { app, key }) => {
    const appId = ctx.db.normalizeId("apps", app);
    const member = appId && (await memberFor(ctx, appId, key));
    return member ? { name: member.name } : null;
  },
});

export const leave = internalMutation({
  args: { app: v.string(), key: v.optional(v.string()) },
  handler: async (ctx, { key }) => {
    const session = key ? await ctx.db.query("sessions").withIndex("by_token", (q) => q.eq("token", key)).unique() : null;
    if (session) await ctx.db.delete("sessions", session._id);
  },
});

export const list = query({
  args: { appId: v.id("apps") },
  handler: async (ctx, { appId }) => {
    const app = await requireApp(ctx, appId);
    if (!(await hasMembers(ctx, appId))) return null;
    const members = await ctx.db.query("members").withIndex("by_app", (q) => q.eq("appId", appId)).order("desc").take(200);
    return { askFirst: !!app.askFirst, members: members.map(({ _id, _creationTime, name, email, status }) => ({ _id, _creationTime, name, email, status })) };
  },
});

export const setStatus = mutation({
  args: { memberId: v.id("members"), status: v.union(v.literal("active"), v.literal("removed")) },
  handler: async (ctx, { memberId, status }) => {
    const member = await ctx.db.get("members", memberId);
    if (!member) throw new ConvexError("Member not found");
    await requireApp(ctx, member.appId);
    await ctx.db.patch("members", memberId, { status });
    if (status === "removed") await endSessions(ctx, memberId);
  },
});

export const setAskFirst = mutation({
  args: { appId: v.id("apps"), askFirst: v.boolean() },
  handler: async (ctx, { appId, askFirst }) => {
    await requireApp(ctx, appId);
    await ctx.db.patch("apps", appId, { askFirst });
  },
});
