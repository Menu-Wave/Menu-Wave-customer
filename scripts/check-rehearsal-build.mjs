import { readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";

const base = process.env.NITRO_PRESET === "vercel" || process.env.VERCEL === "1"
  ? ".vercel/output" : ".output";
const blocked = /\.supabase\.co|sb_(?:publishable|secret)_|SUPABASE_(?:URL|ANON_KEY|SERVICE_ROLE_KEY)/i;
for (const root of [base, "gaming-pilot/dist"]) {
  if (!(await stat(root)).isDirectory()) throw new Error(`Missing rehearsal artifact: ${root}`);
  for (const file of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (!file.isFile() || !/\.(?:cjs|mjs|js|html|css|json|map)$/.test(file.name)) continue;
    const path = join(file.parentPath, file.name);
    if (blocked.test(await readFile(path, "utf8"))) {
      throw new Error(`Supabase reference found in rehearsal artifact: ${path}`);
    }
  }
}
console.log("Rehearsal artifacts passed the production host and key scan.");
