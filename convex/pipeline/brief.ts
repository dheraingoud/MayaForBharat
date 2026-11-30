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
    .array(z.object({ name: z.string().regex(/^[a-z][a-z0-9_-]{0,39}$/), publicRead: z.boolean(), publicCreate: z.boolean() }))
    .max(6),
});

export type Brief = z.infer<typeof briefSchema>;
