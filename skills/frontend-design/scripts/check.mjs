// Run from the site folder after `npm run build`:
//   node <skill>/scripts/check.mjs dist / /shop /contact
// Serves dist from a two-level folder like the live host, opens every route at phone, tablet and laptop widths in light
// and dark, saves screenshots to /tmp/check/shots and prints what is wrong. Needs playwright in the site:
//   npm i -D playwright && npx playwright install chromium
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";

const { chromium } = createRequire(path.join(process.cwd(), "noop.js"))("playwright");
const [dist = "dist", ...args] = process.argv.slice(2);
const routes = args.length ? args : ["/"];
const SIZES = [[390, 844], [768, 1024], [1280, 800]];
const SHOTS = "/tmp/check/shots";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".ico": "image/x-icon" };

// /site/v1/ like the live host, so an absolute path (base "/") breaks here, not live.
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (!url.startsWith("/site/v1/")) return res.writeHead(404).end();
  const file = path.join(dist, url.slice("/site/v1/".length) || "index.html");
  if (!file.startsWith(path.normalize(dist)) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream" }).end(fs.readFileSync(file));
});
await new Promise((ok) => server.listen(4173, ok));
fs.rmSync(SHOTS, { recursive: true, force: true });
fs.mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch();
// Each problem once, with every place it showed up.
const problems = new Map();
const note = (where, what) => problems.set(what, [...(problems.get(what) ?? []), where]);
for (const [width, height] of SIZES) {
  for (const scheme of ["light", "dark"]) {
    const page = await browser.newPage({ viewport: { width, height }, colorScheme: scheme });
    const where = (route) => `${width} ${scheme} #${route}`;
    let route = routes[0];
    // A failed load already shows below as its status and address.
    page.on("console", (m) => m.type() === "error" && !m.text().startsWith("Failed to load resource") && note(where(route), `console error: ${m.text()}`));
    page.on("pageerror", (e) => note(where(route), `page error: ${e.message}`));
    page.on("response", (r) => {
      // Site data and the bot check exist only on the live host.
      if (r.status() >= 400 && !/\/_data\/|challenges\.cloudflare\.com/.test(r.url())) note(where(route), `${r.status()} ${r.url()}`);
    });
    for (route of routes) {
      await page.goto(`http://localhost:4173/site/v1/index.html#${route}`, { waitUntil: "networkidle" });
      await page.evaluate(() => window.scrollTo(0, 0));
      const found = await page.evaluate((phone) => {
        const out = [];
        if (document.documentElement.scrollWidth > innerWidth) out.push(`page is ${document.documentElement.scrollWidth}px wide, screen ${innerWidth}px`);
        for (const img of document.images) if (img.complete && img.naturalWidth === 0) out.push(`image did not load: ${img.src}`);
        if (phone) {
          const small = [...document.querySelectorAll("a, button, input, select, textarea, [role=button]")]
            .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 44 && getComputedStyle(el).visibility !== "hidden"; })
            .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute("aria-label") || el.getAttribute("placeholder") || "").trim().slice(0, 30)}"`);
          if (small.length) out.push(`under 44px to tap: ${small.slice(0, 6).join(", ")}${small.length > 6 ? ` and ${small.length - 6} more` : ""}`);
        }
        return out;
      }, width === 390);
      for (const what of found) note(where(route), what);
      await page.screenshot({ path: `${SHOTS}/${width}-${scheme}-${(route.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "home")}.png`, fullPage: true });
    }
    await page.close();
  }
}
await browser.close();
server.close();
const lines = [...problems].map(([what, places]) => `- ${what} (${places.length === SIZES.length * 2 * routes.length ? "everywhere" : places.join(", ")})`);
console.log(lines.length ? `Fix these, build and run again:\n${lines.join("\n")}` : "No problems found.");
console.log(`Screenshots: ${SHOTS} (look at them yourself before publishing)`);
process.exit(problems.size ? 1 : 0);
