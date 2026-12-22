// Starts turns, holding extra ones in line so the shared NVIDIA keys are not overrun.
import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import type { MutationCtx } from "../_generated/server";

export const MAX_ACTIVE = 6;
const WAITING = { type: "wait", text: "In line behind other apps" };

const running = (ctx: MutationCtx) => ctx.db.query("turns").withIndex("by_status", (q) => q.eq("status", "running"));

const activeCount = async (ctx: MutationCtx) =>
  (await running(ctx).filter((q) => q.neq(q.field("waiting"), true)).take(MAX_ACTIVE)).length;

const schedule = (ctx: MutationCtx, turnId: Id<"turns">, kind: Doc<"turns">["kind"]) =>
  ctx.scheduler.runAfter(0, kind === "plan" ? internal.run.plan : internal.run.build, { turnId });

export async function launch(ctx: MutationCtx, turn: Pick<Doc<"turns">, "appId" | "kind" | "request" | "stage">) {
  const waiting = (await activeCount(ctx)) >= MAX_ACTIVE;
  const turnId = await ctx.db.insert("turns", {
    ...turn, status: "running", events: waiting ? [WAITING] : [], errors: [], stopRequested: false, lastProgressAt: Date.now(), ...(waiting && { waiting }),
  });
  if (!waiting) await schedule(ctx, turnId, turn.kind);
  return turnId;
}

export async function startWaiting(ctx: MutationCtx) {
  const free = MAX_ACTIVE - (await activeCount(ctx));
  if (free <= 0) return;
  const next = await running(ctx).filter((q) => q.eq(q.field("waiting"), true)).take(free);
  for (const turn of next) {
    await ctx.db.patch("turns", turn._id, { waiting: undefined, events: [], lastProgressAt: Date.now() });
    await schedule(ctx, turn._id, turn.kind);
  }
}
