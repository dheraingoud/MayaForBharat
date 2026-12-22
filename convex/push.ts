"use node";
// Sends a notification to every device an owner turned alerts on for.
import { v } from "convex/values";
import { sendNotification } from "web-push";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";

export const send = internalAction({
  args: { ownerId: v.string(), appId: v.id("apps"), title: v.string(), body: v.string() },
  handler: async (ctx, { ownerId, appId, title, body }) => {
    const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey, VAPID_SUBJECT: subject } = process.env;
    if (!publicKey || !privateKey || !subject) return;
    const devices = await ctx.runQuery(internal.alerts.devices, { ownerId });
    await Promise.all(devices.map(async ({ _id, endpoint, p256dh, auth }) => {
      try {
        await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify({ title, body, url: `/dashboard/${appId}` }), { vapidDetails: { subject, publicKey, privateKey }, TTL: 86_400, timeout: 10_000 });
      } catch (error) {
        const { statusCode } = error as { statusCode?: number };
        if (statusCode === 404 || statusCode === 410) await ctx.runMutation(internal.alerts.forget, { device: _id });
        else console.error("Alert not delivered", statusCode);
      }
    }));
  },
});
