// Serves a published app by its slug.
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { publishedPage } from "@/lib/publish/page";

const cache = new Map<string, Awaited<ReturnType<typeof publishedPage>>>();

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const app = await fetchQuery(api.publish.bySlug, { slug });
  if (!app) return new Response("Not found", { status: 404, headers: { "content-type": "text/plain" } });

  let page = cache.get(app.versionId);
  if (!page) {
    page = await publishedPage(app.files, app.name, { appId: app.appId, endpoint: process.env.NEXT_PUBLIC_CONVEX_SITE_URL! });
    if (page.status === 200) {
      cache.set(app.versionId, page);
      if (cache.size > 50) cache.delete(cache.keys().next().value!);
    }
  }
  return new Response(page.html, { status: page.status, headers: page.headers });
}
