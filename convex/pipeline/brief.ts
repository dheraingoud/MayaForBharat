// The structured plan the owner approves before anything is built.
import { z } from "zod";

export const briefSchema = z.object({
  name: z.string().min(1).max(60).describe("App or shop name"),
  language: z.enum(["hi", "en"]),
  theme: z.enum(["saffron", "forest", "ocean", "rose", "midnight"]),
  summary: z.string().max(300).describe("One or two sentences for the owner"),
  pages: z
    .array(z.object({ name: z.string().max(40), purpose: z.string().max(200), features: z.array(z.string().max(200)).max(8).default([]) }))
    .min(1)
    .max(4),
  collections: z
    .array(z.object({ name: z.string().regex(/^[a-z][a-z0-9_-]{0,39}$/), publicRead: z.boolean(), publicCreate: z.boolean(), members: z.enum(["own", "read", "shared"]).optional() }))
    .max(6),
});

const STRING = /"((?:[^"\\]|\\.)*)"(\s*:)?/g;

function salvagePages(text: string) {
  return text.split(/[{]\s*(?="name"\s*:)/).slice(1).map((chunk) => {
    const page = { name: "", purpose: "", features: [] as string[] };
    let key = "";
    for (const [, raw, colon] of chunk.matchAll(STRING)) {
      const value = raw.replace(/\\(.)/g, "$1");
      if (colon) key = value;
      else if (key === "features") page.features.push(value);
      else if (key === "name" || key === "purpose") page[key] = value;
    }
    return { ...page, features: page.features.slice(0, 8) };
  });
}

const unpack = (value: unknown, salvage?: (text: string) => unknown) => {
  if (typeof value !== "string" || !/^\s*\[/.test(value)) return value;
  try {
    return JSON.parse(value);
  } catch {
    return salvage ? salvage(value) : value;
  }
};

export function readPlan(calls: { toolName: string; input: unknown }[]): Brief | null {
  if (calls.length !== 1) throw new Error("The planner gave no clear answer");
  const [{ toolName, input }] = calls;
  if (toolName === "refuse") return null;
  const plan = input as Record<string, unknown>;
  return briefSchema.parse({ ...plan, pages: unpack(plan.pages, salvagePages), collections: unpack(plan.collections) ?? [] });
}

export type Brief = z.infer<typeof briefSchema>;
