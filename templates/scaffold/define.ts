// Contract for src/app.config.tsx, the one file that wires a generated app together.
import type { ReactNode } from "react";

export type AppConfig = {
  name: string;
  theme: "saffron" | "forest" | "ocean" | "rose" | "midnight";
  routes: { path: string; label: string; element: ReactNode }[];
};

export const defineApp = (config: AppConfig) => config;
