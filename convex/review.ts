"use node";
// One visual review pass: a vision model looks at the phone screenshot and lists concrete defects.
import { generateText, hasToolCall, tool } from "ai";
import { v } from "convex/values";
import { z } from "zod";
import { api, internal } from "./_generated/api";
import { action } from "./_generated/server";
import { MODEL_ROLES, NO_THINKING } from "./llm/models";
import { createNim } from "./llm/nim";

const RUBRIC = `You review a phone screenshot of a small shop's app. Call submit_review once.
List only defects a customer would notice: overlapping or cut off text, unreadable contrast, horizontal overflow,
broken or empty sections, placeholder or lorem text, untranslated text, controls too small to tap.
Each issue names the visible element and the fix in one sentence. At most 4. If the screen is acceptable, submit an empty list.
A tile showing one large letter is the intended placeholder for a product without a photo: never report it.
Report text problems only if the text is visibly clipped; do not judge spelling or wording, especially in Hindi.
Do not suggest new features or style preferences. When unsure, submit an empty list.`;

export const run = action({
  args: { turnId: v.id("turns"), image: v.string() },
  handler: async (ctx, { turnId, image }): Promise<number> => {
    const appId = await ctx.runMutation(api.builder.claimReview, { turnId });
    const data = image.split(",")[1];
    if (!appId || !data || image.length > 4_000_000) return 0;

    const nim = createNim();
    const result = await generateText({
      model: nim(MODEL_ROLES.reviewer[0]),
      instructions: RUBRIC,
      messages: [{ role: "user", content: [{ type: "text", text: "Review this screen." }, { type: "file", mediaType: "image/jpeg", data }] }],
      tools: { submit_review: tool({ description: "Submit the defects", inputSchema: z.object({ issues: z.array(z.string()).max(8) }) }) },
      toolChoice: "required",
      stopWhen: hasToolCall("submit_review"),
      providerOptions: NO_THINKING,
      abortSignal: AbortSignal.timeout(60_000),
    });
    const input = result.toolCalls[0]?.input as { issues?: string[] } | undefined;
    const issues = (input?.issues ?? []).filter((issue) => issue.trim().length > 8).slice(0, 4);
    if (issues.length) await ctx.runMutation(internal.turns.polish, { appId, issues });
    return issues.length;
  },
});
