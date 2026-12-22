// Which NIM model serves each pipeline role; first entry wins, the rest are fallbacks.

const SUPER = "nvidia/nemotron-3.5-super-vl-120b-a12b";
const INKLING = "thinkingmachines/inkling-2-mini";
const ULTRA = "nvidia/nemotron-3-ultra-550b-a55b";
const LIGHTNING = "nvidia/nemotron-3.5-lightning-30b-a3b";
const LAGUNA = "poolside/laguna-xs-2.1";

export const MODEL_ROLES = {
  planner: [SUPER, LIGHTNING, ULTRA],
  generator: [INKLING, SUPER, ULTRA],
  fixer: [INKLING, SUPER, LAGUNA],
  router: [LAGUNA, LIGHTNING],
  reviewer: [SUPER],
  transcriber: ["nvidia/nemotron-3-nano-omni-30b-a3b-reasoning"],
} as const;

export type ModelRole = keyof typeof MODEL_ROLES;

export const optionsFor = (id: string) => (id.includes("inkling") ? { nim: { reasoning_effort: "low" } } : NO_THINKING);

export const NO_THINKING = { nim: { chat_template_kwargs: { enable_thinking: false, thinking: false } } };
