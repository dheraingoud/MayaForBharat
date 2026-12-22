"use node";
// Finds the installed packages generated apps are checked against. Convex installs a listed package only if code names it, hence REFERENCED.
import { dirname, sep } from "node:path";
import ts from "typescript";

export const REFERENCED = () => [
  require("@types/react"),
  require("@types/react-dom"),
  require("csstype"),
  require("react-router"),
  require("lucide-react"),
  require("motion"),
  require("date-fns"),
  require("clsx"),
  require("zod"),
];

export const packagesRoot = () => dirname(dirname(dirname(dirname(ts.sys.getExecutingFilePath())))).split(sep).join("/");
