// Public data API used by generated apps. No cookies, so any origin may call it.
import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { httpAction } from "./_generated/server";
import { PHOTO } from "./photos";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "access-control-allow-headers": "content-type, authorization",
  "access-control-max-age": "86400",
};

const reply = (status: number, body: object) => Response.json(body, { status, headers: CORS });

const param = (request: Request, name: string) => new URL(request.url).searchParams.get(name) ?? "";

const caller = (request: Request) => ({
  app: param(request, "app"),
  key: request.headers.get("authorization")?.replace(/^Bearer /, ""),
});

async function readJson(request: Request): Promise<{ data: unknown } | { error: string }> {
  const text = await request.text();
  if (text.length > 16_000) return { error: "Record is too large" };
  try {
    return { data: JSON.parse(text) };
  } catch {
    return { error: "Send JSON" };
  }
}

const http = httpRouter();

for (const path of ["/data", "/photo", "/problem", "/me"]) {
  http.route({ path, method: "OPTIONS", handler: httpAction(async () => new Response(null, { status: 204, headers: CORS })) });
}

http.route({
  path: "/photo",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const refused = await ctx.runQuery(internal.photos.refusal, caller(request));
    if (refused) return reply(refused.status, { error: refused.error });
    const type = request.headers.get("content-type") ?? "";
    const bytes = await request.arrayBuffer();
    if (!PHOTO.types.includes(type) || bytes.byteLength === 0 || bytes.byteLength > PHOTO.bytes) return reply(400, { error: "Choose a smaller JPG, PNG or WebP photo" });
    const storageId = await ctx.storage.store(new Blob([bytes], { type }));
    const url = await ctx.runMutation(internal.photos.keep, { app: param(request, "app") as Id<"apps">, storageId });
    return reply(201, { url });
  }),
});

http.route({
  path: "/data",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const { status, body } = await ctx.runQuery(internal.records.publicList, { ...caller(request), collection: param(request, "collection") });
    return reply(status, body);
  }),
});

http.route({
  path: "/data",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const sent = await readJson(request);
    if ("error" in sent) return reply(400, sent);
    try {
      const { status, body } = await ctx.runMutation(internal.records.publicCreate, { ...caller(request), collection: param(request, "collection"), data: sent.data });
      return reply(status, body);
    } catch {
      return reply(400, { error: "Record could not be saved" });
    }
  }),
});

http.route({
  path: "/data",
  method: "PATCH",
  handler: httpAction(async (ctx, request) => {
    const sent = await readJson(request);
    if ("error" in sent) return reply(400, sent);
    try {
      const { status, body } = await ctx.runMutation(internal.records.keyChange, { ...caller(request), id: param(request, "id"), patch: sent.data });
      return reply(status, body);
    } catch {
      return reply(400, { error: "Record could not be saved" });
    }
  }),
});

http.route({
  path: "/data",
  method: "DELETE",
  handler: httpAction(async (ctx, request) => {
    const { status, body } = await ctx.runMutation(internal.records.keyChange, { ...caller(request), id: param(request, "id") });
    return reply(status, body);
  }),
});

http.route({
  path: "/me",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const member = await ctx.runQuery(internal.members.me, caller(request));
    return member ? reply(200, member) : reply(401, { error: "Sign in to continue" });
  }),
});

http.route({
  path: "/me",
  method: "DELETE",
  handler: httpAction(async (ctx, request) => {
    await ctx.runMutation(internal.members.leave, caller(request));
    return reply(200, {});
  }),
});

http.route({
  path: "/problem",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const sent = await readJson(request);
    const { message, path } = ("data" in sent && sent.data !== null && typeof sent.data === "object" ? sent.data : {}) as { message?: unknown; path?: unknown };
    await ctx.runMutation(internal.problems.report, { app: param(request, "app"), message: String(message ?? "").slice(0, 500), path: String(path ?? "").slice(0, 100) });
    return reply(202, {});
  }),
});

export default http;
