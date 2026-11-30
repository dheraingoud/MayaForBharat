"use node";
// Finds half-built work the type checker accepts: stand-in text, dead links and dead buttons.
import ts from "typescript";
import type { Files } from "./workspace";

const STAND_IN = /(would|will) (be )?(render|appear|go|show|shown|added|displayed)(ed|s)? here|coming soon|not (yet )?implemented|lorem ipsum|\bTODO\b|(graph|chart|image|content) placeholder|placeholder (graph|chart|image|content)/i;
const PATH = /\bpath:\s*["']([^"']*)["']/g;
const ANY = "…";

const matches = (route: string, target: string) => {
  const want = route.split("/").filter(Boolean);
  const got = target.split(/[?#]/)[0].split("/").filter(Boolean);
  return route === "*" || (want.length === got.length && want.every((part, i) => part.startsWith(":") || part === got[i]));
};

const literal = (node: ts.Node | undefined): string | null => {
  if (!node) return null;
  if (ts.isJsxExpression(node)) return literal(node.expression);
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isTemplateExpression(node)) return node.head.text + node.templateSpans.map((span) => ANY + span.literal.text).join("");
  return null;
};

const inForm = (node: ts.Node): boolean =>
  !!node.parent && ((ts.isJsxElement(node.parent) && node.parent.openingElement.tagName.getText() === "form") || inForm(node.parent));

const inLink = (node: ts.Node): boolean =>
  !!node.parent && ((ts.isJsxElement(node.parent) && ["Link", "NavLink", "a"].includes(node.parent.openingElement.tagName.getText())) || inLink(node.parent));

const emptyHandler = (value: ts.JsxAttributeValue | undefined) =>
  !!value && ts.isJsxExpression(value) && !!value.expression && ts.isArrowFunction(value.expression) && ts.isBlock(value.expression.body) && value.expression.body.statements.length === 0;

function inspect(path: string, code: string, routes: string[]) {
  const source = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const problems: string[] = [];
  const report = (node: ts.Node, text: string) => problems.push(`${path}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1} ${text}`);
  const link = (node: ts.Node, target: string | null) => {
    if (target?.startsWith("/") && routes.length && !routes.some((route) => matches(route, target))) {
      report(node, `links to ${target} but no route matches it. Add the route in app.config or change the link`);
    }
  };

  const element = (node: ts.JsxOpeningElement | ts.JsxSelfClosingElement) => {
    const tag = node.tagName.getText();
    const attributes = node.attributes.properties;
    const named = (name: string) => attributes.find((attribute): attribute is ts.JsxAttribute => ts.isJsxAttribute(attribute) && attribute.name.getText() === name);
    if (tag === "Link" || tag === "NavLink") link(node, literal(named("to")?.initializer));
    if (tag !== "button" && tag !== "Button") return;
    if (attributes.some(ts.isJsxSpreadAttribute)) return;
    const click = named("onClick");
    const submits = literal(named("type")?.initializer) === "submit" || (tag === "button" && !named("type") && inForm(node));
    if (emptyHandler(click?.initializer) || (!click && !submits && !named("disabled") && !inLink(node))) {
      report(node, "has a button that does nothing. Make it work or remove it");
    }
  };

  const visit = (node: ts.Node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) element(node);
    if (ts.isCallExpression(node) && node.expression.getText() === "navigate") link(node, literal(node.arguments[0]));
    if ((ts.isJsxText(node) || ts.isStringLiteralLike(node)) && STAND_IN.test(node.getText())) {
      report(node, "shows stand-in text instead of the feature. Build the real thing");
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return problems;
}

export function incomplete(files: Files): string[] {
  const routes = [...(files["src/app.config.tsx"] ?? "").matchAll(PATH)].map((match) => match[1]);
  return Object.entries(files).flatMap(([path, code]) => inspect(path, code, routes));
}
