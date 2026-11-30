// Public data API used by generated apps. No cookies, so any origin may call it.
import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};

const reply = (status: number, body: object) => Response.json(body, { status, headers: CORS });

const params = (request: Request) => {
  const search = new URL(request.url).searchParams;
  return { app: search.get("app") ?? "", collection: search.get("collection") ?? "" };
};

const http = httpRouter();

http.route({
  path: "/data",
  method: "OPTIONS",
  handler: httpAction(async () => new Response(null, { status: 204, headers: CORS })),
});

http.route({
  path: "/data",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const { status, body } = await ctx.runQuery(internal.records.publicList, params(request));
    return reply(status, body);
  }),
});

http.route({
  path: "/data",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const text = await request.text();
    if (text.length > 16_000) return reply(400, { error: "Record is too large" });
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      return reply(400, { error: "Send JSON" });
    }
    try {
      const { status, body } = await ctx.runMutation(internal.records.publicCreate, { ...params(request), data });
      return reply(status, body);
    } catch {
      return reply(400, { error: "Record could not be saved" });
    }
  }),
});

export default http;
