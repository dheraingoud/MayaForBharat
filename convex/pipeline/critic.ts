// Second opinion on a clean build: which promised features are absent or faked.
import { generateText, hasToolCall, tool, type LanguageModel } from "ai";
import { z } from "zod";
import { NO_THINKING } from "../llm/models";
import type { Brief } from "./brief";
import type { Files } from "./workspace";

const RUBRIC = `You are the strict product reviewer of a small web app. Call submit_review once.
Compare the code with the promised features. Report a promised feature only if it is absent, faked, static where it must respond to input, or unreachable.
Components imported from @maya/kit are complete and tested. <RecordBook> already lets people add, search, filter by its filterBy field, edit, delete, tick yes/no fields and attach photos, and shows an empty state. <OrderForm> collects name, phone and note and confirms. <ProductGrid>, <CartSheet>, <DataTable> and charts work as given. <MemberGate> and <MemberMenu> are the complete sign-in and sign-out, and the server already limits each member to what they may see.
Each item: the page file, what is missing, and what to build, in one or two sentences. At most 5, most important first.
Quote the promised feature in each item. Never report anything that was not promised: no extra options, edge cases, style taste, wording or accessibility. If every promised feature works, submit an empty list.`;

const describe = (brief: Brief) =>
  brief.pages.map((page) => `${page.name}: ${page.purpose}\n${page.features.map((feature) => `  - ${feature}`).join("\n")}`).join("\n");

export async function missingFeatures(model: LanguageModel, brief: Brief, files: Files): Promise<string[]> {
  const code = Object.entries(files).map(([path, content]) => `--- ${path}\n${content}`).join("\n");
  const result = await generateText({
    model,
    instructions: RUBRIC,
    prompt: `Promised:\n${brief.summary}\n${describe(brief)}\n\nCode:\n${code.slice(0, 90_000)}`,
    tools: { submit_review: tool({ description: "Submit the missing features", inputSchema: z.object({ missing: z.array(z.string()).max(10) }) }) },
    toolChoice: "required",
    stopWhen: hasToolCall("submit_review"),
    providerOptions: NO_THINKING,
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(60_000),
  });
  const input = result.toolCalls[0]?.input as { missing?: string[] } | undefined;
  return (input?.missing ?? []).filter((item) => item.trim().length > 8).slice(0, 5);
}
