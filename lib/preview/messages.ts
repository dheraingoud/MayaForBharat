// Messages the sandboxed preview sends to its host, and the status they add up to.

export type PreviewMessage = { type: "rendered" | "blank" | "error" | "selected" | "screenshot" | "route" | "log" | "probe"; detail: string };
export type PreviewRoute = { path: string; routes: { path: string; label: string }[] };
export type PreviewState = { status: "loading" | "rendered" | "blank" | "error" | "unavailable"; errors: string[] };

const TYPES = new Set(["rendered", "blank", "error", "selected", "screenshot", "route", "log", "probe"]);

export function readPreviewMessage(data: unknown): PreviewMessage | null {
  const message = data as { source?: string; type?: string; detail?: unknown } | null;
  if (message?.source !== "maya-preview" || !TYPES.has(message.type ?? "")) return null;
  return { type: message.type as PreviewMessage["type"], detail: String(message.detail ?? "") };
}

export function previewState(state: PreviewState = { status: "loading", errors: [] }, message?: PreviewMessage): PreviewState {
  if (!message) return state;
  if (message.type === "error") {
    const errors = state.errors.includes(message.detail) ? state.errors : [...state.errors, message.detail].slice(-10);
    return { status: "error", errors };
  }
  if (state.status === "error" || (message.type !== "rendered" && message.type !== "blank")) return state;
  return { ...state, status: message.type };
}
