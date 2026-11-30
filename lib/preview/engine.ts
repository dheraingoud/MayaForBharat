// The one in-browser esbuild instance, held on globalThis so reloaded modules reuse it.
type Esbuild = typeof import("esbuild-wasm/esm/browser");

const store = globalThis as { mayaEsbuild?: Promise<Esbuild> };
const browser = () => import("esbuild-wasm/esm/browser");

export function loadEngine(load: () => Promise<Esbuild> = browser) {
  store.mayaEsbuild ??= load()
    .then(async (esbuild) => {
      await esbuild.initialize({ wasmURL: "/esbuild.wasm" }).catch((error: unknown) => {
        if (!String(error).includes("more than once")) throw error;
      });
      return esbuild;
    })
    .catch((error: unknown) => {
      store.mayaEsbuild = undefined;
      throw error;
    });
  return store.mayaEsbuild;
}
