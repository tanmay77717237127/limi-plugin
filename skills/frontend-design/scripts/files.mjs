// node files.mjs dist > files.json  — every file in dist with its path and size, for upload_site.
import fs from "node:fs";
import path from "node:path";

const root = process.argv[2] ?? "dist";
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const files = walk(root).map((f) => ({ path: path.relative(root, f).split(path.sep).join("/"), size: fs.statSync(f).size }));
const hidden = files.filter((f) => f.path.split("/").some((part) => part.startsWith(".")));
if (hidden.length) {
  console.error(`Remove hidden files from ${root} (upload refuses them): ${hidden.map((f) => f.path).join(", ")}`);
  process.exit(1);
}
console.log(JSON.stringify(files));
