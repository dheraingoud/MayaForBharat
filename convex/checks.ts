"use node";
// Node action that runs the server-side checks for a generated app.
import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { typecheck } from "./pipeline/typecheck";

export const run = internalAction({
  args: { files: v.array(v.object({ path: v.string(), content: v.string() })) },
  handler: async (_ctx, { files }) =>
    typecheck(Object.fromEntries(files.map(({ path, content }) => [path, content]))),
});
