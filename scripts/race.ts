// Races live NIM models on whole apps and scores speed and correctness: bun scripts/race.ts model [model...]
import { mkdirSync, writeFileSync } from "node:fs";
import { createKeyPool, readNvidiaKeys } from "../convex/llm/keys";
import { createNim } from "../convex/llm/nim";
import { runAgent } from "../convex/pipeline/agent";
import { autofix } from "../convex/pipeline/autofix";
import type { Brief } from "../convex/pipeline/brief";
import { incomplete } from "../convex/pipeline/complete";
import { policy } from "../convex/pipeline/policy";
import { generatePrompt, instructionsFor } from "../convex/pipeline/prompts";
import { typecheck } from "../convex/pipeline/typecheck";
import { createWorkspace } from "../convex/pipeline/workspace";
import { composeApp } from "../lib/scaffold/compose";

const LIMIT_MS = 170_000;
const TASKS: Record<string, { idea: string; brief: Brief }> = {
  expenses: {
    idea: "An app to note my daily expenses, with categories and a monthly chart",
    brief: {
      name: "Kharcha", language: "en", theme: "ocean", summary: "Track daily expenses",
      pages: [
        { name: "Expenses", purpose: "Add and manage expenses", features: ["Add an expense with amount, category, note and date", "List expenses newest first", "Edit an expense in a dialog", "Delete an expense", "Filter by category", "Add a photo of the bill"] },
        { name: "Summary", purpose: "See where money goes", features: ["Total spent this month", "Bar chart of spending by category", "Line chart of daily spending this month", "Set a monthly budget with a slider and see what is left"] },
      ],
      collections: [{ name: "expenses", publicRead: false, publicCreate: false }, { name: "settings", publicRead: false, publicCreate: false }],
    },
  },
  booking: {
    idea: "अपने salon के लिए booking app, जिसमें ग्राहक service, तारीख और समय चुन सकें",
    brief: {
      name: "रूप Salon", language: "hi", theme: "rose", summary: "Salon की booking",
      pages: [
        { name: "Services", purpose: "Services और दाम", features: ["Services के card दाम और समय के साथ", "नाम से खोजें", "हर service से booking पर जाएँ"] },
        { name: "Booking", purpose: "Appointment लें", features: ["Service चुनें", "तारीख और खाली समय चुनें", "नाम और phone भरें", "कुल दाम देखें"] },
      ],
      collections: [{ name: "bookings", publicRead: false, publicCreate: true }],
    },
  },
};

const nim = createNim(createKeyPool(readNvidiaKeys(process.env), { perMinute: 40 }));

async function race(id: string, name: string) {
  const { idea, brief } = TASKS[name];
  const workspace = createWorkspace({});
  const started = Date.now();
  let first = 0;
  let steps = 0;
  let error = "";
  await runAgent({
    models: [nim(id)], instructions: instructionsFor(brief), prompt: generatePrompt(idea, brief), workspace,
    signal: AbortSignal.timeout(LIMIT_MS), onEvent: () => void (first ||= Date.now() - started), onStep: () => void steps++,
  }).catch((cause: unknown) => void (error = String(cause).slice(0, 160)));
  const seconds = Math.round((Date.now() - started) / 100) / 10;
  const files = workspace.files();
  const complete = "src/app.config.tsx" in files;
  const fixed = complete ? autofix(files, brief.name) : files;
  const problems = complete ? [...policy(fixed, brief.collections), ...typecheck(composeApp(fixed).files)] : ["no app"];
  const folder = `.audit/race/${name}-${id.replace("/", "_")}`;
  mkdirSync(folder, { recursive: true });
  writeFileSync(`${folder}/files.json`, JSON.stringify(fixed, null, 1));
  console.log(JSON.stringify({ task: name, id, seconds, firstFile: Math.round(first / 100) / 10, steps, files: Object.keys(files).length, chars: Object.values(files).join("").length, problems: problems.length, gaps: incomplete(fixed).length, sample: problems.slice(0, 3), error }));
}

const models = process.argv.slice(2);
await Promise.all(models.flatMap((id) => Object.keys(TASKS).map((name) => race(id, name))));
