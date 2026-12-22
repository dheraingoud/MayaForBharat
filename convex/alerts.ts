// Which of an owner's phones and browsers get a notification when a visitor adds something.
import { ConvexError, v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { requireOwner } from "./model/auth";

const PUSH_SERVICE = /^https:[/][/]([a-z0-9-]+[.])*(fcm[.]googleapis[.]com|push[.]services[.]mozilla[.]com|push[.]apple[.]com|notify[.]windows[.]com)[/]/;
const MAX_DEVICES = 10;

const byEndpoint = { endpoint: v.string() };

export const publicKey = query({ args: {}, handler: async () => process.env.VAPID_PUBLIC_KEY ?? null });

export const turnOn = mutation({
  args: { ...byEndpoint, p256dh: v.string(), auth: v.string() },
  handler: async (ctx, device) => {
    const ownerId = await requireOwner(ctx);
    if (!PUSH_SERVICE.test(device.endpoint) || device.endpoint.length > 1000 || device.p256dh.length > 200 || device.auth.length > 100) throw new ConvexError("This browser cannot get alerts");
    const known = await ctx.db.query("devices").withIndex("by_endpoint", (q) => q.eq("endpoint", device.endpoint)).unique();
    if (known) return ctx.db.patch("devices", known._id, { ...device, ownerId });
    const mine = await ctx.db.query("devices").withIndex("by_owner", (q) => q.eq("ownerId", ownerId)).take(MAX_DEVICES);
    if (mine.length === MAX_DEVICES) await ctx.db.delete("devices", mine[0]._id);
    await ctx.db.insert("devices", { ...device, ownerId });
  },
});

export const turnOff = mutation({
  args: byEndpoint,
  handler: async (ctx, { endpoint }) => {
    const ownerId = await requireOwner(ctx);
    const known = await ctx.db.query("devices").withIndex("by_endpoint", (q) => q.eq("endpoint", endpoint)).unique();
    if (known?.ownerId === ownerId) await ctx.db.delete("devices", known._id);
  },
});

export const devices = internalQuery({
  args: { ownerId: v.string() },
  handler: (ctx, { ownerId }) => ctx.db.query("devices").withIndex("by_owner", (q) => q.eq("ownerId", ownerId)).take(MAX_DEVICES),
});

export const forget = internalMutation({
  args: { device: v.id("devices") },
  handler: async (ctx, { device }) => {
    if (await ctx.db.get("devices", device)) await ctx.db.delete("devices", device);
  },
});
