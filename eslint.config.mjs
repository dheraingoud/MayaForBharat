import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "convex/_generated/**",
    "public/**",
    "templates/**",
  ]),
  { files: ["kit/**"], rules: { "@next/next/no-img-element": "off", "@next/next/no-location-assign-relative-destination": "off", "@typescript-eslint/no-explicit-any": "off" } },
  { files: ["components/builder/orb/**"], rules: { "react-hooks/set-state-in-effect": "off" } },
  { files: ["convex/pipeline/packages.ts"], rules: { "@typescript-eslint/no-require-imports": "off" } },
]);

export default eslintConfig;
