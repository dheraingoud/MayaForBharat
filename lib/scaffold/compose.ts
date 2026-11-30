// Merges model-written files into the fixed scaffold, refusing paths it does not own.
import scaffold from "./files.json";

export const OWNED = /^src[/](app[.]config[.]tsx|(pages|components)[/]([A-Za-z0-9_-]+[/])*[A-Za-z0-9_-]+[.]tsx?)$/;

export const kitApi: string = scaffold.api;
export const themeCss: string = scaffold.theme;
export const sampleApp: Record<string, string> = scaffold.sample;
export const examplePages: Record<string, string> = scaffold.examples;

export function composeApp(appFiles: Record<string, string>) {
  const entries = Object.entries(appFiles);
  return {
    files: { ...Object.fromEntries(entries.filter(([path]) => OWNED.test(path))), ...(scaffold.files as Record<string, string>) },
    rejected: entries.map(([path]) => path).filter((path) => !OWNED.test(path)),
  };
}
