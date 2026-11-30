// Bundles a generated app held in memory into one ES module with any esbuild instance.
import type * as Esbuild from "esbuild-wasm";
import { ALIASES } from "../scaffold/aliases";
import { PACKAGES } from "./packages";

type Builder = Pick<typeof Esbuild, "build">;
export type Files = Record<string, string>;
export type Bundle = { code: string; errors: string[] };

const EXTENSIONS = ["", ".tsx", ".ts", ".jsx", ".js", "/index.tsx", "/index.ts"];

function resolveLocal(files: Files, importer: string, specifier: string) {
  const request = specifier in ALIASES ? ALIASES[specifier].replace("src/", "@/") : specifier;
  const alias = request.startsWith("@/");
  const base = new URL(alias ? "src/" : importer, "file:///");
  const target = new URL(alias ? request.slice(2) : request, base).pathname.slice(1);
  return EXTENSIONS.map((extension) => target + extension).find((path) => path in files);
}

function virtualFiles(files: Files, packagesFrom?: string): Esbuild.Plugin {
  return {
    name: "virtual-files",
    setup(build) {
      build.onResolve({ filter: /.*/ }, ({ path, importer, kind, namespace }) => {
        if (packagesFrom && namespace !== "app" && kind !== "entry-point") return undefined;
        if (kind === "entry-point") return { path, namespace: "app" };
        if (path in ALIASES || path.startsWith(".") || path.startsWith("@/")) {
          const found = resolveLocal(files, importer, path);
          return found
            ? { path: found, namespace: "app" }
            : { errors: [{ text: `Cannot find "${path}" imported by ${importer}` }] };
        }
        if (!(path in PACKAGES)) return { errors: [{ text: `Package "${path}" is not allowed` }] };
        return packagesFrom ? undefined : { path, external: true };
      });
      build.onLoad({ filter: /.*/, namespace: "app" }, ({ path }) =>
        path.endsWith(".css")
          ? { contents: "", loader: "js" }
          : { contents: files[path], loader: path.endsWith(".json") ? "json" : "tsx", resolveDir: packagesFrom },
      );
    },
  };
}

const describeError = ({ text, location }: Esbuild.Message) =>
  location ? `${location.file.replace(/^app:/, "")}:${location.line} ${text}` : text;

export async function bundlePreview(esbuild: Builder, files: Files, entry: string, packagesFrom?: string): Promise<Bundle> {
  try {
    const result = await esbuild.build({
      entryPoints: [entry],
      bundle: true,
      write: false,
      format: "esm",
      jsx: "automatic",
      charset: "utf8",
      logLevel: "silent",
      plugins: [virtualFiles(files, packagesFrom)],
      ...(packagesFrom && { minify: true, define: { "process.env.NODE_ENV": '"production"' } }),
    });
    return { code: result.outputFiles[0].text, errors: [] };
  } catch (error) {
    const messages = (error as Esbuild.BuildFailure).errors;
    return { code: "", errors: messages ? messages.map(describeError) : [String(error)] };
  }
}
