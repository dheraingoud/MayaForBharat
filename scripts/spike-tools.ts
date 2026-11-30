// Live spike: can each candidate model stream correct write_file and edit_file calls?
import { isStepCount, streamText, tool } from "ai";
import { z } from "zod";
import { createKeyPool, readNvidiaKeys } from "../convex/llm/keys";
import { createNim } from "../convex/llm/nim";

const models = process.argv.slice(2);
const nim = createNim(createKeyPool(readNvidiaKeys(process.env), { perMinute: 40 }));

for (const id of models) {
  const files = new Map<string, string>([["src/App.tsx", "export default function App() { return <h1>Old</h1>; }"]]);
  const calls: string[] = [];
  let deltas = 0;
  let firstDeltaMs = 0;
  const started = Date.now();
  try {
    const result = streamText({
      model: nim(id),
      abortSignal: AbortSignal.timeout(120_000),
      stopWhen: isStepCount(4),
      instructions: "You edit React files only through tools. Do not print code in text.",
      prompt: "1) Create src/components/PriceTag.tsx exporting a component that shows a rupee price prop. 2) In src/App.tsx change the heading text Old to Sharma Kirana using edit_file.",
      tools: {
        write_file: tool({
          description: "Create or replace a file",
          inputSchema: z.object({ path: z.string(), content: z.string() }),
          execute: async ({ path, content }) => {
            files.set(path, content);
            calls.push(`write:${path}`);
            return { ok: true };
          },
        }),
        edit_file: tool({
          description: "Replace exact text in an existing file. old must match once.",
          inputSchema: z.object({ path: z.string(), edits: z.array(z.object({ old: z.string(), new: z.string() })).min(1) }),
          execute: async ({ path, edits }) => {
            let content = files.get(path) ?? "";
            for (const edit of edits) {
              if (content.split(edit.old).length !== 2) return { ok: false, error: "old must match exactly once" };
              content = content.replace(edit.old, () => edit.new);
            }
            files.set(path, content);
            calls.push(`edit:${path}`);
            return { ok: true };
          },
        }),
      },
    });
    for await (const part of result.stream) {
      if (part.type === "tool-input-delta") {
        deltas++;
        firstDeltaMs ||= Date.now() - started;
      }
      if (part.type === "error") throw part.error;
    }
    const ok = files.has("src/components/PriceTag.tsx") && files.get("src/App.tsx")!.includes("Sharma Kirana");
    console.log(JSON.stringify({ id, ok, calls, deltas, firstDeltaMs, totalMs: Date.now() - started }));
  } catch (error) {
    console.log(JSON.stringify({ id, ok: false, calls, totalMs: Date.now() - started, error: String(error).slice(0, 300) }));
  }
}
