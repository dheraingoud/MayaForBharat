// Which NIM model serves each pipeline role; first entry wins, the rest are fallbacks.

const SUPER = "nvidia/nemotron-3.5-super-vl-120b-a12b";
const MINIMAX = "minimaxai/minimax-m3.1-flash";
const ULTRA = "nvidia/nemotron-3-ultra-550b-a55b";
const LAGUNA = "poolside/laguna-xs-2.1";

export const MODEL_ROLES = {
  planner: [SUPER, MINIMAX],
  generator: [SUPER, MINIMAX, ULTRA],
  fixer: [SUPER, LAGUNA, MINIMAX],
  router: [LAGUNA, "nvidia/nemotron-3.5-lightning-30b-a3b"],
  reviewer: [SUPER],
  transcriber: ["nvidia/nemotron-3-nano-omni-30b-a3b-reasoning"],
} as const;

export type ModelRole = keyof typeof MODEL_ROLES;

export const NO_THINKING = { nim: { chat_template_kwargs: { enable_thinking: false, thinking: false } } };
