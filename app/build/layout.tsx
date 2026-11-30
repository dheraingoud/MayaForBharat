// Private screens: signed-in owners only.
import type { ReactNode } from "react";
import { ConvexReady } from "@/components/maya/convex-ready";
import { requireSignIn } from "@/lib/require-sign-in";

export default async function Layout({ children }: { children: ReactNode }) {
  await requireSignIn();
  return <ConvexReady>{children}</ConvexReady>;
}
