// news-image-20261204 — Friday 4 December 2026 in one image.
//
// The entry ships entry.png next to this file: six verified stories from
// Friday 4 December 2026 (Nvidia's Senate grilling, the Epstein files
// bill, the Kyiv mall strike, Eisenkot's coalition, Kim's state visit to
// China, Bitcoin's plunge below $2tn), drawn with sharp vector text so
// every headline stays legible and no text is ever garbled.
//
// At run time the program only copies that bundled image into the output
// directory. No network, no clock, no randomness — the same input bytes
// always produce the same output bytes, so two runs write identical files.
//
// Local check (the grader uses /output; locally point it at a temp dir):
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// (the program creates the output directory itself when it is missing,
// so there is no need to mkdir it first)

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const IMAGE = new URL('./entry.png', import.meta.url);
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const DEST = join(OUT_DIR, 'entry.png');

const MAX_BYTES = 1024 * 1024;
const MAX_SIDE = 1024;

const bytes = readFileSync(IMAGE);
const problems = validateImage(bytes);
if (problems.length > 0) {
  for (const p of problems) console.error(`entry.png check failed: ${p}`);
  process.exit(1);
}

mkdirSync(OUT_DIR, { recursive: true });
copyFileSync(IMAGE, DEST);
const dims = imageDimensions(bytes)!;
console.error(`ok: ${DEST} (${bytes.length} bytes, ${dims.width}x${dims.height})`);

/** Human-readable list of everything wrong with the image, empty if fine. */
function validateImage(b: Buffer): string[] {
  const found: string[] = [];
  if (b.length > MAX_BYTES) {
    found.push(`${b.length} bytes exceeds the ${MAX_BYTES} byte limit`);
  }
  const dims = imageDimensions(b);
  if (dims === null) {
    found.push('not a PNG or JPEG image');
  } else if (dims.width > MAX_SIDE || dims.height > MAX_SIDE) {
    found.push(`${dims.width}x${dims.height} exceeds ${MAX_SIDE}x${MAX_SIDE}`);
  }
  return found;
}

/** Width and height from a PNG IHDR chunk or a JPEG frame header. */
function imageDimensions(b: Buffer): { width: number; height: number } | null {
  const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length >= 24 && pngMagic.every((v, i) => b[i] === v)) {
    if (b.subarray(12, 16).toString('ascii') !== 'IHDR') return null;
    const w = b.readUInt32BE(16);
    const h = b.readUInt32BE(20);
    return { width: w, height: h };
  }
  if (b.length < 3 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null;
  let pos = 2;
  while (pos + 9 <= b.length && b[pos] === 0xff) {
    const marker = b[pos + 1]!;
    if (marker === 0xff) {
      pos += 1;
    } else if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      pos += 2;
    } else if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { width: b.readUInt16BE(pos + 7), height: b.readUInt16BE(pos + 5) };
    } else if (marker === 0xd9 || marker === 0xda) {
      return null;
    } else {
      pos += 2 + b.readUInt16BE(pos + 2);
    }
  }
  return null;
}
