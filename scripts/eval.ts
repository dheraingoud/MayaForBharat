// Builds golden ideas with the live models and scores them: bun scripts/eval.ts [name...]
import { ConvexHttpClient } from "convex/browser";
import { writeFileSync } from "node:fs";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { incomplete } from "../convex/pipeline/complete";

const IDEAS: Record<string, string> = {
  learnml: "Build me LearnML: a machine learning and deep learning website where users can visualise ML and DL algorithms, tweak their parameters and see interactive graphs",
  kirana: "मेरी किराना दुकान के लिए app बनाओ जहाँ ग्राहक सामान देखकर order करें",
  khata: "A khata app for my tea stall to track who owes me money and who has paid",
  tailor: "Booking app for my tailoring studio: customers pick a service, date and time slot",
  emi: "An EMI and savings calculator with charts showing how the balance changes over the years",
  quiz: "A GK quiz game for school children with a timer, score and review of wrong answers",
};

const client = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
const pause = () => new Promise((resolve) => setTimeout(resolve, 3000));

async function settle(appId: Id<"apps">, kind?: string) {
  let seen: string[] = [];
  for (;;) {
    const state = await client.query(api.builder.state, { appId });
    if (kind && state.turn!.kind === kind) seen = state.turn!.events.map((event) => `${event.type}:${event.text}`);
    if (state.turn!.status !== "running" || (kind && state.turn!.kind !== kind)) return { ...state, seen };
    await pause();
  }
}

async function run(name: string) {
  const started = Date.now();
  const appId = await client.mutation(api.builder.createFromIdea, { idea: IDEAS[name] });
  const planned = await settle(appId);
  const brief = planned.app.brief && JSON.parse(planned.app.brief);
  if (!brief) return { name, appId, status: `plan ${planned.turn!.status}` };
  const planSeconds = Math.round((Date.now() - started) / 1000);
  await client.mutation(api.builder.approve, { appId, brief });
  const built = await settle(appId, "build");
  const buildSeconds = Math.round((Date.now() - started) / 1000) - planSeconds;
  const reviewed = built.turn!.kind === "review" ? await settle(appId) : null;
  const last = reviewed ?? built;
  return {
    name,
    appId,
    status: reviewed ? "done" : built.turn!.status,
    review: reviewed?.turn!.status ?? "none",
    reviewSeconds: reviewed ? Math.round((Date.now() - started) / 1000) - planSeconds - buildSeconds : 0,
    reviewSteps: reviewed?.turn!.events.map((event) => `${event.type}:${event.text}`) ?? [],
    planSeconds,
    buildSeconds,
    theme: brief.theme,
    features: brief.pages.reduce((total: number, page: { features?: string[] }) => total + (page.features?.length ?? 0), 0),
    files: Object.keys(last.files).length,
    kilochars: Math.round(Object.values(last.files).join("").length / 100) / 10,
    gaps: incomplete(last.files),
    errors: last.turn!.errors.map((error) => error.slice(0, 200)),
    steps: built.seen,
  };
}

const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(IDEAS);
const results = [];
for (const name of names) {
  const result = await run(name);
  results.push(result);
  console.log(JSON.stringify(result));
}
writeFileSync(".eval-results.json", JSON.stringify(results, null, 2));
