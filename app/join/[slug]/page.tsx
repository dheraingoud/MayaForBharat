// Where people sign in to an app built with MAYA.
import type { Metadata } from "next";
import { ConvexReady } from "@/components/maya/convex-ready";
import { Join } from "@/components/maya/join";

export const metadata: Metadata = { title: "Sign in · MAYA", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-10">
      <ConvexReady><Join slug={slug} /></ConvexReady>
    </main>
  );
}
