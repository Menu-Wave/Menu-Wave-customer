import { readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";
import { build } from "vite";

const root = fileURLToPath(new URL("../gaming-pilot/", import.meta.url));
await build({ root, configFile: join(root, "vite.config.mjs") });

const types = new Map([
  ["html", "text/html; charset=utf-8"],
  ["js", "text/javascript; charset=utf-8"],
  ["css", "text/css; charset=utf-8"],
  ["webp", "image/webp"],
  ["svg", "image/svg+xml"],
]);
const dist = new URL("../gaming-pilot/dist/", import.meta.url);
const assets = {};
for (const file of (await readdir(dist, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile())) {
  const path = join(file.parentPath, file.name);
  const key = relative(fileURLToPath(dist), path);
  const type = types.get(key.split(".").at(-1));
  if (!type) throw new Error(`Unexpected gaming pilot output: ${key}`);
  assets[key] = { type, body: (await readFile(path)).toString("base64") };
}
if (!assets["index.html"]) throw new Error("Missing gaming pilot HTML entry");
await writeFile(new URL("../src/lib/gaming-pilot-assets.generated.mjs", import.meta.url),
  `export default ${JSON.stringify(assets)};\n`);
