// news-image-20261204 entry (Node 22, standard library only).
//
// The entry is the pre-rendered front page in entry.png beside this file.
// This program places it where the grader reads it, /output/entry.png
// (or $MAKEFUN_OUTPUT_DIR/entry.png outside the grader's container),
// and refuses to hand over a picture that breaks the gate in RULES.txt:
// at most 1 MiB, at most 1024 by 1024 pixels, a whole PNG.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The picture is drawn in advance by render.py in the build workspace
// (not shipped here); this program draws nothing and makes no network
// calls, so repeated runs write byte-identical output.

import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";

const MAX_BYTES = 1048576; // 1 MiB, the gate's cap from RULES.txt
const MAX_SIDE = 1024; // the gate's pixel cap, both sides
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const source = new URL("./entry.png", import.meta.url);

// The grader names the output directory (MAKEFUN_OUTPUT_DIR) or the file
// itself (MAKEFUN_OUTPUT); default is /output/entry.png. The program
// creates the destination directory itself instead of relying on the
// caller to mkdir it first.
function resolveDest(): string {
  const env = process.env;
  if (env.MAKEFUN_OUTPUT) {
    return env.MAKEFUN_OUTPUT.endsWith(".png")
      ? env.MAKEFUN_OUTPUT
      : join(env.MAKEFUN_OUTPUT, "entry.png");
  }
  return join(env.MAKEFUN_OUTPUT_DIR ?? "/output", "entry.png");
}

const dest = resolveDest();

function pngSize(bytes) {
  if (bytes.length < 24 || !bytes.subarray(0, 8).equals(PNG_MAGIC)) return null;
  if (bytes.toString("ascii", 12, 16) !== "IHDR") return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

const data = readFileSync(source);
const size = pngSize(data);
if (size === null) {
  console.error("gate: entry.png is not a whole PNG (bad magic or IHDR)");
  process.exit(1);
}
if (data.length > MAX_BYTES) {
  console.error(`gate: entry.png is ${data.length} bytes, past the 1 MiB cap`);
  process.exit(1);
}
if (size.width > MAX_SIDE || size.height > MAX_SIDE) {
  console.error(`gate: entry.png is ${size.width}x${size.height}, past 1024x1024`);
  process.exit(1);
}

mkdirSync(dirname(dest), { recursive: true });
copyFileSync(source, dest);

// Confirm the copy landed whole: same bytes as the source, still a PNG.
const copied = readFileSync(dest);
if (!copied.equals(data)) {
  console.error(`copy: ${dest} differs from entry.png after copying`);
  process.exit(1);
}
console.log(`entry.png: ${size.width}x${size.height}, ${data.length} bytes -> ${dest}`);
