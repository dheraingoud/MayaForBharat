// Counts voice transcriptions, which run outside a build turn.
import { internalMutation } from "./_generated/server";
import { requireOwner } from "./model/auth";
import { charge } from "./model/usage";

export const voice = internalMutation({
  args: {},
  handler: async (ctx) => charge(ctx, await requireOwner(ctx), "voice"),
});
