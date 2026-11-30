// Copies the esbuild WebAssembly binary into public/ so the browser can load it.
import { copyFileSync, mkdirSync } from "node:fs";

mkdirSync("public", { recursive: true });
copyFileSync("node_modules/esbuild-wasm/esbuild.wasm", "public/esbuild.wasm");
