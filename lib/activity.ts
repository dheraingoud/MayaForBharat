// Turns pipeline events into short lines anyone can read.
import type { copy } from "./i18n";

type Labels = (typeof copy)["en"]["builder"];

const subject = (path: string) => (path.endsWith("app.config.tsx") ? "app" : path.split("/").at(-1)!.replace(/[.]tsx?$/, ""));

export function describeActivity(events: { type: string; text: string }[], t: Labels): string[] {
  const lines = events.filter((event) => event.type !== "check").map((event) => {
    if (event.type === "write") return `${t.writing}: ${subject(event.text)}`;
    if (event.type === "edit") return `${t.changing}: ${subject(event.text)}`;
    if (event.type === "model") return t.backup;
    if (event.type === "wait") return t.waiting;
    return t.polishing;
  });
  return lines.filter((line, index) => line !== lines[index - 1]);
}
