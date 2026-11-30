// Chrome half of the audit: every page at desktop and phone size, then the dead-control probe.
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";

const out = process.argv[2];
const documents = JSON.parse(readFileSync(`${out}/documents.json`, "utf8"));
const browser = await chromium.launch({ channel: "chrome" });
const report = {};

async function open(html, width, height, onMessage) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.exposeFunction("tell", onMessage);
  await page.goto("http://localhost:4000/kit", { waitUntil: "networkidle" }).catch(() => {});
  await page.evaluate(([doc, w, h]) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;border:0;z-index:2147483647;background:white`;
    addEventListener("message", (event) => {
      if (event.source === frame.contentWindow) window.tell(event.data.type, String(event.data.detail));
    });
    document.body.appendChild(frame);
    frame.srcdoc = doc;
    window.send = (type, detail) => frame.contentWindow.postMessage({ source: "maya-host", type, detail }, "*");
  }, [html, width, height]);
  await page.waitForTimeout(5000);
  return page;
}

for (const [name, html] of Object.entries(documents)) {
  const entry = { errors: new Set(), routes: [], dead: null, overflow: [] };
  const listen = (type, detail) => {
    if (type === "error") entry.errors.add(detail.slice(0, 200));
    if (type === "route") entry.routes = JSON.parse(detail).routes;
    if (type === "probe") entry.dead = JSON.parse(detail);
  };
  for (const [size, width, height] of [["desk", 1280, 900], ["phone", 390, 844]]) {
    const page = await open(html, width, height, listen);
    const frame = page.frames()[1];
    for (const route of entry.routes.length ? entry.routes : [{ path: "/" }]) {
      await page.evaluate((path) => window.send("navigate", path), route.path);
      await page.waitForTimeout(900);
      const wide = await frame.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => 0);
      if (wide > 2) entry.overflow.push(`${size} ${route.path} by ${wide}px`);
      await page.screenshot({ path: `${out}/${name}-${size}${route.path.replace(/\W+/g, "-")}.png` });
    }
    if (size === "desk") {
      await page.evaluate(() => window.send("navigate", "/"));
      await page.evaluate(() => window.send("probe"));
      for (let i = 0; i < 90 && entry.dead === null; i++) await page.waitForTimeout(1000);
    }
    await page.close();
  }
  report[name] = { pages: entry.routes.map((route) => route.path), errors: [...entry.errors], dead: entry.dead, overflow: entry.overflow };
  console.log(name, JSON.stringify(report[name]));
}
writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
await browser.close();
