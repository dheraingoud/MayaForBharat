// Fails when a registered model id is missing from the live NIM catalog.
import { MODEL_ROLES } from "../convex/llm/models";
import { NIM_BASE_URL } from "../convex/llm/nim";

const response = await fetch(`${NIM_BASE_URL}/models`);
const { data } = (await response.json()) as { data: { id: string }[] };
const live = new Set(data.map((model) => model.id));
const missing = [...new Set(Object.values(MODEL_ROLES).flat())].filter((id) => !live.has(id));
console.log(`live models: ${live.size}; missing: ${missing.join(", ") || "none"}`);
process.exit(missing.length ? 1 : 0);
