"use client";
// Holds a private screen until Convex has the sign-in token.
import { useConvexAuth } from "convex/react";
import type { ReactNode } from "react";

export function ConvexReady({ children }: { children: ReactNode }) {
  return useConvexAuth().isLoading ? null : children;
}
