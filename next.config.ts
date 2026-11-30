import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/((?!p/).*)",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self)" },
      ],
    }];
  },
  serverExternalPackages: ["esbuild"],
  outputFileTracingIncludes: { "/p/[slug]": [
    "./node_modules/tailwindcss/index.css",
    ...["react", "react-dom", "scheduler", "react-router", "cookie", "set-cookie-parser", "lucide-react", "motion", "framer-motion", "motion-dom", "motion-utils", "tslib", "date-fns", "clsx", "zod"].map((name) => `./node_modules/${name}/**/*`),
  ] },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
