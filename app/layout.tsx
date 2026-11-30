// Root layout: fonts, metadata and client providers.
import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { DM_Sans, Hind, JetBrains_Mono, Sora } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const sora = Sora({ variable: "--font-sora", subsets: ["latin"] });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"] });
const hind = Hind({ variable: "--font-hind", subsets: ["devanagari"], weight: ["400", "500", "600", "700"] });
const jetBrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "MAYA",
  description: "Build apps by speaking, in Hindi or English.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="hi" suppressHydrationWarning>
      <body className={`${sora.variable} ${dmSans.variable} ${hind.variable} ${jetBrains.variable} font-sans antialiased`}>
        <ClerkProvider>
          <Providers>{children}</Providers>
        </ClerkProvider>
      </body>
    </html>
  );
}
