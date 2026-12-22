// Free-tier fairness: how much one owner may ask of MAYA per day, counted in Indian time.
import { ConvexError } from "convex/values";
import type { MutationCtx } from "../_generated/server";

export const DAILY = { request: 60, voice: 100 };
const IST_MS = 5.5 * 60 * 60_000;

export async function charge(ctx: MutationCtx, ownerId: string, kind: keyof typeof DAILY) {
  if (ownerId === process.env.MAYA_DEV_OWNER) return;
  const day = new Date(Date.now() + IST_MS).toISOString().slice(0, 10);
  const today = await ctx.db.query("usage").withIndex("by_owner_day", (q) => q.eq("ownerId", ownerId).eq("day", day).eq("kind", kind)).unique();
  if (today && today.count >= DAILY[kind]) throw new ConvexError("आज की free limit पूरी हो गई, रात 12 बजे फिर शुरू होगी। · You have used today's free limit. It resets at midnight.");
  if (today) await ctx.db.patch("usage", today._id, { count: today.count + 1 });
  else await ctx.db.insert("usage", { ownerId, day, kind, count: 1 });
}
