// Drives one real plan and build against the local deployment and prints what happened.
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";

const client = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
const [idea, existing, change] = process.argv.slice(2);
const started = Date.now();
const seconds = () => Math.round((Date.now() - started) / 1000);

async function settle(appId: Id<"apps">) {
  let seen = 0;
  for (;;) {
    const state = await client.query(api.builder.state, { appId });
    for (const event of state.turn!.events.slice(seen)) console.log(`${seconds()}s ${event.type} ${event.text}`);
    seen = state.turn!.events.length;
    if (state.turn!.status !== "running") {
      console.log(`${seconds()}s ${state.turn!.kind} ${state.turn!.status} | ${state.messages.at(-1)?.text}`);
      for (const error of state.turn!.errors) console.log(`  ${error.slice(0, 300)}`);
      return state;
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
}

if (existing) {
  await client.mutation(api.builder.send, { appId: existing as Id<"apps">, text: change });
  const state = await settle(existing as Id<"apps">);
  console.log(Object.keys(state.files).join(" "));
} else {
  const appId = await client.mutation(api.builder.createFromIdea, { idea });
  console.log(`app ${appId}`);
  const planned = await settle(appId);
  const brief = planned.app.brief && JSON.parse(planned.app.brief);
  console.log(JSON.stringify(brief));
  if (brief) {
    await client.mutation(api.builder.approve, { appId, brief });
    const built = await settle(appId);
    console.log(Object.entries(built.files).map(([path, content]) => `${path}:${content.length}`).join(" "));
  }
}
