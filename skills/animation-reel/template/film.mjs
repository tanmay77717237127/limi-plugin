#!/usr/bin/env node
// Every command the film needs. Run `node film.mjs` for the list.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HOME = path.dirname(fileURLToPath(import.meta.url));
process.chdir(HOME);
const HELP = `node film.mjs <command>

  voice [name]            reads script.json aloud with Kokoro, a free voice on this computer -> audio/
  words [--guide]         recordings in audio/ -> word times (--guide: guessed times, no voice needed)
  mix                     mix.py -> out/mix.wav
  sheet <name> <frames>   stills on one sheet, out/<name>.jpg. Frames: 0,45,90 or /15 for every 15th
  draft                   small, quick film with sound -> out/draft.mp4
  render                  full size -> out/film.mp4
  check                   looks at every frame of out/film.mp4
  doctor                  says what this computer is missing

Options: --scale 0.5   --jobs 2   --clean (no words on screen)
         --minutes 8 (stop after that long; run the same command again to carry on)
BROWSER=/path/to/chrome picks the browser. FILM_GL=metal|d3d11|gl|swiftshader picks how it draws.`;

const [cmd, ...rest] = process.argv.slice(2);
const opts = {}, args = [];
for (let i = 0; i < rest.length; i++) {
  if (["--scale", "--jobs", "--minutes"].includes(rest[i])) opts[rest[i].slice(2)] = Number(rest[++i]);
  else if (rest[i].startsWith("--")) opts[rest[i].slice(2)] = true;
  else args.push(rest[i]);
}
const fail = (m) => { console.error(m); process.exit(1); };
process.on("uncaughtException", (e) => fail(String(e.message).split("\n").slice(0, 2).join("\n")));
const has = (c, a) => spawnSync(c, a, { stdio: "ignore" }).status === 0;

// ---- Python with numpy: the one that is here, or a private one in .venv ----
function python(list) {
  const venv = path.join(HOME, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
  let py = [venv, "python3", "python"].find((p) => has(p, ["-c", "import numpy"]));
  if (!py) {
    const base = ["python3", "python"].find((p) => has(p, ["--version"])) ?? fail("Python 3 is missing. Install it from python.org, then try again.");
    console.log("Setting up numpy in .venv (once)...");
    if (!has(base, ["-m", "venv", ".venv"]) || !has(venv, ["-m", "pip", "install", "-q", "numpy"])) fail("Could not install numpy. Run: pip install numpy");
    py = venv;
  }
  run(py, list);
}
function run(py, list) {
  const r = spawnSync(py, list, { stdio: "inherit", env: { ...process.env, PYTHONPATH: path.join(HOME, "tools"), PYTHONDONTWRITEBYTECODE: "1" } });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

// ---- Kokoro lives in its own .venv-voice: it runs on Python 3.10 to 3.14 only ----
function voice(list) {
  const py = path.join(HOME, ".venv-voice", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
  if (!has(py, ["-c", "import kokoro_onnx"])) {
    const fits = ["-c", "import sys; sys.exit(not (3, 10) <= sys.version_info[:2] <= (3, 14))"];
    const base = ["python3.13", "python3.12", "python3.14", "python3.11", "python3.10", "python3", "python"].find((p) => has(p, fits)) ?? fail("The free voice needs Python 3.10 to 3.14. Mac: brew install python@3.13. Others: python.org");
    console.log("Setting up the free voice in .venv-voice (once)...");
    if (!has(base, ["-m", "venv", "--clear", ".venv-voice"]) || !has(py, ["-m", "pip", "install", "-q", "kokoro-onnx==0.7.0"])) fail("Could not install the voice. See why with: .venv-voice/bin/python -m pip install kokoro-onnx==0.7.0");
  }
  run(py, ["tools/voice.py", ...list]);
}

// ---- the browser that draws ----
const findIn = (dir, names, depth = 4) => {
  if (!depth || !fs.existsSync(dir)) return null;
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? 1 : -1))) {
    const p = path.join(dir, e.name);
    if (names.includes(e.name) && !fs.statSync(p).isDirectory()) return p;
    if (e.isDirectory()) { const hit = findIn(p, names, depth - 1); if (hit) return hit; }
  }
  return null;
};
async function browserPath() {
  if (process.env.BROWSER) return process.env.BROWSER;
  const { chromium } = await import("playwright-core");
  const cache = { darwin: "Library/Caches/ms-playwright", win32: "AppData/Local/ms-playwright" }[process.platform] ?? ".cache/ms-playwright";
  const dirs = [process.env.PLAYWRIGHT_BROWSERS_PATH, "/opt/pw-browsers", path.join(os.homedir(), cache)].filter(Boolean);
  for (const names of [["chrome-headless-shell", "chrome-headless-shell.exe", "headless_shell"], ["chrome", "chrome.exe", "Chromium", "Google Chrome for Testing", "chromium"]])
    for (const d of dirs) { const p = findIn(d, names, 7); if (p) return p; }
  const installed = [chromium.executablePath(), "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
  return installed.find((p) => p && fs.existsSync(p)) ?? null;
}
const gl = process.env.FILM_GL ?? { darwin: "metal", win32: "d3d11" }[process.platform] ?? "swiftshader";

async function bundle() {
  if (!fs.existsSync("node_modules")) fail("Run `npm install` in this folder first.");
  if (!fs.existsSync("src/words.json")) fail("No word times yet. Run: node film.mjs words --guide");
  const { build } = await import("esbuild");
  const r = await build({ entryPoints: ["src/index.ts"], bundle: true, write: false, format: "esm", target: "es2022", loader: { ".woff2": "dataurl", ".png": "dataurl", ".jpg": "dataurl", ".glb": "dataurl" }, logLevel: "error" });
  return r.outputFiles[0].text;
}
async function openPage(code, scale, quiet) {
  const { chromium } = await import("playwright-core");
  const executablePath = (await browserPath()) ?? fail("No browser to draw with. Run: npx playwright-core install chromium-headless-shell");
  const browser = await chromium.launch({ executablePath, args: [`--use-angle=${gl}`, "--use-gl=angle", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-dev-shm-usage"] });
  const page = await browser.newPage();
  page.setDefaultTimeout(0);
  const errors = new Set();
  page.on("pageerror", (e) => errors.add(e.message));
  page.on("console", (m) => { const t = m.text().slice(0, 600); if (m.type() === "error" && !errors.has(t)) { errors.add(t); console.error(t); } });
  await page.setContent("<!doctype html><title>film</title>");
  await page.addScriptTag({ content: code, type: "module" });
  const info = await page.evaluate(async () => { addEventListener("error", () => (window.broken = true)); addEventListener("unhandledrejection", () => (window.broken = true)); for (let i = 0; i < 400 && !window.film && !window.broken; i++) await new Promise((r) => setTimeout(r, 50)); return window.film?.ready ?? null; }).catch((e) => { errors.add(e.message); return null; });
  if (!info) { await browser.close(); fail([...errors].join("\n") || "The film did not open."); }
  const frame = async (f, quality) => Buffer.from(await page.evaluate(([f, s, c, q]) => window.film.frame(f, s, c, q), [f, scale, !!opts.clean, quality]), "base64");
  if (!quiet) { fs.mkdirSync("out", { recursive: true }); fs.writeFileSync("out/film.json", JSON.stringify(info)); }
  return { browser, page, info, frame };
}
const ffmpeg = (a) => { const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...a], { stdio: ["ignore", "inherit", "inherit"] }); if (r.status !== 0) fail("ffmpeg stopped. Is it installed? Try: ffmpeg -version"); };

async function sheet(name = "sheet", frames = "/30") {
  const scale = opts.scale ?? 0.5, { browser, info, frame } = await openPage(await bundle(), scale), dir = `out/${name}`;
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const list = frames.startsWith("/") ? Array.from({ length: Math.ceil(info.total / +frames.slice(1)) }, (_, i) => i * +frames.slice(1)) : frames.split(",").map(Number);
  if (list.some((f) => !(f >= 0 && f < info.total))) fail(`The film runs from frame 0 to ${info.total - 1}.`);
  const t0 = Date.now();
  for (const [i, f] of list.entries()) { fs.writeFileSync(`${dir}/${String(i).padStart(4, "0")}-f${f}.jpg`, await frame(f, 0.92)); }
  await browser.close();
  const files = fs.readdirSync(dir).sort(), cols = Math.min(6, files.length);
  fs.writeFileSync(`${dir}/list.txt`, files.map((f) => `file '${f}'`).join("\n"));
  ffmpeg(["-f", "concat", "-safe", "0", "-i", `${dir}/list.txt`, "-vf", `scale=360:-2,tile=${cols}x${Math.ceil(files.length / cols)}`, "-frames:v", "1", "-update", "1", `out/${name}.jpg`]);
  fs.rmSync(`${dir}/list.txt`);
  console.log(`out/${name}.jpg, left to right: ${list.join(", ")}  (${((Date.now() - t0) / 1000 / list.length).toFixed(1)} s a still)`);
}

const PART = 30;
async function film(outFile, { scale, crf }) {
  const code = await bundle(), key = createHash("sha1").update(code).update(JSON.stringify([scale, crf, !!opts.clean])).digest("hex").slice(0, 10), dir = `out/parts-${key}`;
  for (const d of fs.existsSync("out") ? fs.readdirSync("out") : []) if (d.startsWith("parts-") && d !== `parts-${key}`) fs.rmSync(`out/${d}`, { recursive: true });
  fs.mkdirSync(dir, { recursive: true });
  const jobs = opts.jobs ?? (gl === "swiftshader" ? Math.max(1, Math.floor(os.cpus().length / 4)) : 3), t0 = Date.now(), stopAt = opts.minutes ? t0 + opts.minutes * 60000 : Infinity;
  const first = await openPage(code, scale), total = first.info.total, file = (p) => `${dir}/${String(p).padStart(4, "0")}.mp4`;
  const parts = Array.from({ length: Math.ceil(total / PART) }, (_, i) => i), todo = parts.filter((p) => !fs.existsSync(file(p)));
  let done = 0, left = todo.reduce((n, p) => n + Math.min(PART, total - p * PART), 0);
  if (left < total) console.log(`Carrying on: ${total - left} of ${total} frames are done.`);
  const worker = async (w) => {
    while (todo.length && Date.now() < stopAt) {
      const p = todo.shift(), tmp = `${file(p)}.tmp.mp4`;
      const enc = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", "30", "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", String(crf), "-preset", "medium", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", tmp], { stdio: ["pipe", "inherit", "inherit"] });
      const closed = new Promise((ok, no) => { enc.on("error", no); enc.on("close", (c) => (c ? no(new Error("ffmpeg stopped")) : ok())); });
      for (let f = p * PART; f < Math.min(total, (p + 1) * PART); f++) { enc.stdin.write(await w.frame(f, 1)); done++; left--; }
      enc.stdin.end(); await closed; fs.renameSync(tmp, file(p));
      const each = (Date.now() - t0) / 1000 / done;
      console.log(`${total - left}/${total} frames, ${each.toFixed(2)} s each, about ${Math.ceil((each * left) / 60)} min left`);
    }
  };
  const workers = todo.length ? [first, ...(await Promise.all(Array.from({ length: Math.min(jobs, todo.length) - 1 }, () => openPage(code, scale, true))))] : [first];
  await Promise.all(workers.map(worker));
  await Promise.all(workers.map((w) => w.browser.close()));
  if (todo.length) { console.log("Stopped on time. Run the same command again to carry on."); process.exit(3); }
  fs.writeFileSync(`${dir}/list.txt`, parts.map((p) => `file '${path.basename(file(p))}'`).join("\n"));
  const sound = fs.existsSync("out/mix.wav") ? ["-i", "out/mix.wav", "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", "256k", "-t", String(total / 30)] : [];
  if (!sound.length) console.log("No out/mix.wav yet, so this one is silent. Run: node film.mjs mix");
  ffmpeg(["-f", "concat", "-safe", "0", "-i", `${dir}/list.txt`, ...sound, "-c:v", "copy", "-movflags", "+faststart", outFile]);
  console.log(`${outFile}, ${(fs.statSync(outFile).size / 1e6).toFixed(1)} MB`);
}

async function doctor() {
  const line = (ok, what, fix) => console.log(`${ok ? "ok      " : "MISSING "} ${what}${ok ? "" : `. ${fix}`}`);
  line(+process.versions.node.split(".")[0] >= 20, `Node ${process.versions.node}`, "Node 20 or newer is needed");
  line(has("ffmpeg", ["-version"]) && has("ffprobe", ["-version"]), "ffmpeg", "Mac: brew install ffmpeg. Linux: apt install ffmpeg. Windows: winget install ffmpeg");
  line(has("python3", ["--version"]) || has("python", ["--version"]), "Python 3", "Get it from python.org");
  line(fs.existsSync("node_modules"), "npm packages", "Run: npm install");
  if (!fs.existsSync("node_modules")) return;
  const b = await browserPath();
  line(!!b, `a browser to draw with${b ? ` (${b})` : ""}`, "Run: npx playwright-core install chromium-headless-shell");
  if (!b || !fs.existsSync("src/words.json")) return;
  const p = await openPage(await bundle(), opts.scale ?? 1); await p.frame(0, 0.9);
  const t0 = Date.now(); for (const f of [1, 2, 3]) await p.frame(f, 1);
  const each = (Date.now() - t0) / 3000; console.log(`draws with ${await p.page.evaluate(() => window.film.gpu())}\none full-size frame takes ${each.toFixed(1)} s, so a 30 second film takes about ${Math.ceil((each * 900) / 60)} min with one job`);
  await p.browser.close();
}

if (cmd === "voice") voice(args);
else if (cmd === "words") python(["tools/words.py", ...(opts.guide ? ["--guide"] : [])]);
else if (cmd === "mix") python(["mix.py"]);
else if (cmd === "check") python(["tools/check.py", args[0] ?? "out/film.mp4"]);
else if (cmd === "sheet") await sheet(...args);
else if (cmd === "draft") await film("out/draft.mp4", { scale: opts.scale ?? 1 / 3, crf: 24 });
else if (cmd === "render") await film("out/film.mp4", { scale: opts.scale ?? 1, crf: 17 });
else if (cmd === "doctor") await doctor();
else { console.log(HELP); if (cmd) process.exitCode = 1; }
