// Serves a published app by its slug.
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { CONVEX_SITE } from "@/lib/convex-site";
import { lockedPage, publishedPage } from "@/lib/publish/page";

const cache = new Map<string, Awaited<ReturnType<typeof publishedPage>>>();

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const key = new URL(request.url).searchParams.get("key") ?? undefined;
  const app = await fetchQuery(api.publish.bySlug, { slug, key });
  if (!app) return new Response("Not found", { status: 404, headers: { "content-type": "text/plain" } });
  const guarded: Record<string, string> = key || app.locked ? { "cache-control": "private, no-store", "x-robots-tag": "noindex" } : {};
  if (app.locked) {
    const { html, status, headers } = lockedPage();
    return new Response(html, { status, headers: { ...headers, ...guarded } });
  }

  let page = cache.get(app.versionId);
  if (!page) {
    page = await publishedPage(app.files, app.name, { appId: app.appId, endpoint: CONVEX_SITE });
    if (page.status === 200) {
      cache.set(app.versionId, page);
      if (cache.size > 50) cache.delete(cache.keys().next().value!);
    }
  }
  return new Response(page.html, { status: page.status, headers: { ...page.headers, ...guarded } });
}
