// node upload.mjs <upload_site-result.json> [dist]  — PUT every file to its upload link, 8 at a time, retrying network errors and 5xx.
import fs from "node:fs";

const [resultFile, root = "dist"] = process.argv.slice(2);
const { uploads } = JSON.parse(fs.readFileSync(resultFile, "utf8"));
const failed = [];
const put = async (u, tries = 3) => {
  const res = await fetch(u.uploadUrl, { method: "PUT", headers: u.headers, body: fs.readFileSync(`${root}/${u.path}`) }).catch(() => null);
  if (res?.ok) return;
  if (tries > 1 && (!res || res.status >= 500)) return put(u, tries - 1);
  failed.push(`${u.path}: ${res ? res.status : "network error"}`);
};
const queue = [...uploads];
await Promise.all(Array.from({ length: 8 }, async () => { while (queue.length) await put(queue.shift()); }));
if (failed.length) {
  // 403: the link expired (10 minutes) or a header changed; call upload_site again with the same files and versionKey.
  console.error(`Not uploaded:\n${failed.join("\n")}`);
  process.exit(1);
}
console.log(`uploaded ${uploads.length}`);
