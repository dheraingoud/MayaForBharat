"use client";
// Theme and language providers shared by every screen.
import { useAuth } from "@clerk/nextjs";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { LanguageProvider } from "@/components/maya/language";

const scriptProps = typeof window === "undefined" ? undefined : ({ type: "application/json" } as const);

const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem scriptProps={scriptProps}>
      <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
        <LanguageProvider>{children}</LanguageProvider>
      </ConvexProviderWithClerk>
    </ThemeProvider>
  );
}
