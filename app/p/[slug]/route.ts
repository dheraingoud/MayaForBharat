// Serves a published app by its slug, sends old names to the current one and counts visitors.
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { after } from "next/server";
import { api } from "@/convex/_generated/api";
import { CONVEX_SITE } from "@/lib/convex-site";
import { lockedPage, publishedPage } from "@/lib/publish/page";

const BOT = /bot|crawl|spider|preview|whatsapp|facebookexternalhit|telegram|slack|curl|vercel/i;
const cache = new Map<string, Awaited<ReturnType<typeof publishedPage>>>();

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const here = new URL(request.url);
  const key = here.searchParams.get("key") ?? undefined;
  const app = await fetchQuery(api.publish.bySlug, { slug, key });
  if (!app) return new Response("Not found", { status: 404, headers: { "content-type": "text/plain" } });
  if (app.slug !== slug) return Response.redirect(new URL(`/p/${app.slug}${here.search}`, here), 307);
  const guarded: Record<string, string> = key || app.locked || here.searchParams.has("member") ? { "cache-control": "private, no-store", "x-robots-tag": "noindex" } : {};
  if (app.locked) {
    const { html, status, headers } = lockedPage();
    return new Response(html, { status, headers: { ...headers, ...guarded } });
  }

  if (!key && !BOT.test(request.headers.get("user-agent") ?? "bot")) after(() => fetchMutation(api.publish.visit, { slug }).catch(() => {}));

  const { appId, name, slug: current, about, versionId } = app;
  const fresh = JSON.stringify([versionId, name, current, about]);
  let page = cache.get(fresh);
  if (!page) {
    page = await publishedPage(app.files, { appId, slug: current, name, ...about, endpoint: CONVEX_SITE, url: `${here.origin}/p/${current}` });
    if (page.status === 200) {
      cache.set(fresh, page);
      if (cache.size > 50) cache.delete(cache.keys().next().value!);
    }
  }
  return new Response(page.html, { status: page.status, headers: { ...page.headers, ...guarded } });
}
