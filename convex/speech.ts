"use node";
// Turns a short recording into text with a NIM audio model.
import { ConvexError, v } from "convex/values";
import { action } from "./_generated/server";
import { MODEL_ROLES } from "./llm/models";
import { NIM_BASE_URL, rotatingFetch, sharedPool } from "./llm/nim";

const MAX_BASE64 = 1_400_000;

export const transcribe = action({
  args: { audio: v.string() },
  handler: async (ctx, { audio }): Promise<string> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity && !process.env.MAYA_DEV_OWNER) throw new ConvexError("Sign in to continue");
    if (audio.length === 0 || audio.length > MAX_BASE64) throw new ConvexError("Record up to 30 seconds");

    const send = rotatingFetch(sharedPool());
    const response = await send(`${NIM_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(45_000),
      body: JSON.stringify({
        model: MODEL_ROLES.transcriber[0],
        temperature: 0,
        max_tokens: 800,
        chat_template_kwargs: { enable_thinking: false },
        messages: [{
          role: "user",
          content: [
            { type: "text", text: "Transcribe this audio exactly in the language and script spoken (Hindi in Devanagari). Output only the transcript. If there is no speech, output nothing." },
            { type: "input_audio", input_audio: { data: audio, format: "wav" } },
          ],
        }],
      }),
    });
    if (!response.ok) throw new ConvexError("Could not hear that. Please try again");
    const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    return (body.choices?.[0]?.message?.content ?? "").trim().slice(0, 2000);
  },
});
