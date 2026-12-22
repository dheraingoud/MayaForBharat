// Validation and limits for data that generated apps store.
import { ConvexError } from "convex/values";

export type RecordData = Record<string, string | number | boolean | null>;

export const LIMITS = { keys: 40, string: 2000, bytes: 8000, perCollection: 2000, publicPerMinute: 30, fullList: 1000, alertEveryMs: 30_000, perMember: 500 };
const RESERVED = new Set(["id", "createdAt", "mine", "memberName"]);
const KEY = /^[A-Za-z][A-Za-z0-9_]{0,39}$/;
export const COLLECTION = /^[a-z][a-z0-9_-]{0,39}$/;

export function cleanRecord(input: unknown): RecordData {
  if (typeof input !== "object" || input === null || Array.isArray(input)) throw new ConvexError("Record must be an object");
  const entries = Object.entries(input).filter(([key]) => !RESERVED.has(key));
  if (entries.length === 0 || entries.length > LIMITS.keys) throw new ConvexError("Record has no fields or too many");
  for (const [key, value] of entries) {
    if (!KEY.test(key)) throw new ConvexError(`Field name "${key.slice(0, 40)}" is not allowed`);
    const scalar = value === null || typeof value === "boolean" || Number.isFinite(value) || (typeof value === "string" && value.length <= LIMITS.string);
    if (!scalar) throw new ConvexError(`Field "${key}" must be short text, a number or true/false`);
  }
  const data = Object.fromEntries(entries) as RecordData;
  if (JSON.stringify(data).length > LIMITS.bytes) throw new ConvexError("Record is too large");
  return data;
}

export const toItem = (doc: { _id: string; _creationTime: number; data: RecordData }) => ({
  ...doc.data,
  id: doc._id,
  createdAt: doc._creationTime,
});
