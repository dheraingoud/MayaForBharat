// Crashes reported by live apps. The sender is the public, so only known error shapes are kept.
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";

const NAME = "[A-Za-z_$][\\w$]{0,40}";
const KNOWN = [
  `TypeError: Cannot read properties of (undefined|null) \\(reading '${NAME}'\\)`,
  `TypeError: Cannot set properties of (undefined|null) \\(setting '${NAME}'\\)`,
  `TypeError: (${NAME}\\.){0,3}${NAME} is not (a function|iterable|a constructor)`,
  `ReferenceError: ${NAME} is not defined`,
  `ReferenceError: Cannot access '${NAME}' before initialization`,
  "RangeError: (Invalid time value|Maximum call stack size exceeded|Invalid array length|Invalid count value: -?[0-9]{1,6})",
  "Minified React error #[0-9]{1,4}",
].map((shape) => new RegExp(shape));
const PATH = /^\/[\w/-]{0,60}$/;
const GENERIC = "The page stopped working or stayed blank";
const PER_APP = 10;
const QUIET_MS = 10_000;

export const knownError = (text: string) => KNOWN.map((shape) => shape.exec(text)?.[0]).find(Boolean) ?? GENERIC;

export const report = internalMutation({
  args: { app: v.string(), message: v.string(), path: v.string() },
  handler: async (ctx, args) => {
    const appId = ctx.db.normalizeId("apps", args.app);
    const app = appId && (await ctx.db.get("apps", appId));
    if (!app?.publishedVersion) return;
    const message = knownError(args.message);
    const path = PATH.test(args.path) ? args.path : "/";
    const known = await ctx.db.query("problems").withIndex("by_app", (q) => q.eq("appId", appId!)).take(PER_APP);
    const same = known.find((problem) => problem.message === message && problem.path === path);
    if (same) {
      if (Date.now() - same.lastAt > QUIET_MS) await ctx.db.patch("problems", same._id, { count: same.count + 1, lastAt: Date.now() });
      return;
    }
    if (known.length === PER_APP) return;
    await ctx.db.insert("problems", { appId: appId!, message, path, count: 1, lastAt: Date.now() });
    if (known.length === 0) await ctx.scheduler.runAfter(0, internal.push.send, { ownerId: app.ownerId, appId: appId!, title: app.name, body: "आपकी live app में दिक्कत है · Your live app has a problem" });
  },
});
