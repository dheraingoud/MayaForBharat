"use node";
// Type-checks a generated app held in memory against the real React types.
import ts from "typescript";
import { ALIASES } from "../../lib/scaffold/aliases";
import { packagesRoot, REFERENCED } from "./packages";

const ROOT = "/__app__/";
const AMBIENT = `declare module "*.css";`;

const options: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  strict: true,
  noImplicitAny: false,
  noEmit: true,
  skipLibCheck: true,
  lib: ["lib.es2022.d.ts", "lib.dom.d.ts"],
  types: [],
  baseUrl: ROOT,
  paths: Object.fromEntries([...Object.entries(ALIASES).map(([name, path]) => [name, [path]]), ["@/*", ["src/*"]]]),
};

export const checkedPackages = REFERENCED;

export function typecheck(files: Record<string, string>): string[] {
  const virtual = new Map(Object.entries(files).map(([path, text]) => [ROOT + path, text]));
  virtual.set(`${ROOT}ambient.d.ts`, AMBIENT);

  const host = ts.createCompilerHost(options);
  const installed = packagesRoot();
  const realFile = (name: string) => name.replace(ROOT, `${installed}/`);
  const read = (name: string) => virtual.get(name) ?? ts.sys.readFile(realFile(name));
  host.fileExists = (name) => virtual.has(name) || ts.sys.fileExists(realFile(name));
  host.readFile = read;
  host.directoryExists = (name) => name.startsWith(ROOT) || ts.sys.directoryExists(name);
  host.getSourceFile = (name, target) => {
    const text = read(name);
    return text === undefined ? undefined : ts.createSourceFile(name, text, target, true);
  };

  const program = ts.createProgram([...virtual.keys()], options, host);

  return ts.getPreEmitDiagnostics(program).map((diagnostic) => {
    const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, " ");
    if (!diagnostic.file || diagnostic.start === undefined) return message;
    const { line } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
    return `${diagnostic.file.fileName.replace(ROOT, "")}:${line + 1} ${message}`;
  });
}
