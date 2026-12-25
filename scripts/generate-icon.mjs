import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pnpmDir = path.join(process.cwd(), "node_modules", ".pnpm");
const sharpEntry = fs
  .readdirSync(pnpmDir)
  .find((entry) => entry.startsWith("sharp@"));
const sharp = require(
  sharpEntry
    ? path.join(pnpmDir, sharpEntry, "node_modules", "sharp")
    : "sharp"
);

const outDir = path.join(process.cwd(), "build");
fs.mkdirSync(outDir, { recursive: true });

// Apple-inspired squircle icon matching the Electron splash screen monogram
const svg = `<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="256" y1="24" x2="256" y2="488" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1f2937" />
      <stop offset="100%" stop-color="#0b1120" />
    </linearGradient>
    <linearGradient id="rim" x1="256" y1="24" x2="256" y2="488" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="rgba(255,255,255,0.22)" />
      <stop offset="100%" stop-color="rgba(255,255,255,0.03)" />
    </linearGradient>
  </defs>
  <rect x="24" y="24" width="464" height="464" rx="112" fill="url(#bg)" />
  <rect x="25.5" y="25.5" width="461" height="461" rx="110.5" stroke="url(#rim)" stroke-width="3" />
  <rect x="148" y="132" width="224" height="44" rx="22" fill="#FFFFFF" />
  <rect x="148" y="230" width="156" height="44" rx="22" fill="#FFFFFF" fill-opacity="0.88" />
  <rect x="148" y="132" width="44" height="248" rx="22" fill="#FFFFFF" />
  <circle cx="336" cy="356" r="24" fill="#4ade80" />
</svg>`;

const pngPath = path.join(outDir, "icon.png");
await sharp(Buffer.from(svg)).resize(256, 256).png().toFile(pngPath);

// Build multi-resolution Windows ICO containing PNG-encoded frames (Vista+)
const sizes = [16, 32, 48, 64, 128, 256];
const frames = await Promise.all(
  sizes.map(async (size) => ({
    size,
    data: await sharp(Buffer.from(svg)).resize(size, size).png().toBuffer(),
  }))
);

const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: ICO
header.writeUInt16LE(frames.length, 4);

let offset = 6 + frames.length * 16;
const dirEntries = frames.map(({ size, data }) => {
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size === 256 ? 0 : size, 0);
  entry.writeUInt8(size === 256 ? 0 : size, 1);
  entry.writeUInt8(0, 2); // palette
  entry.writeUInt8(0, 3); // reserved
  entry.writeUInt16LE(1, 4); // planes
  entry.writeUInt16LE(32, 6); // bpp
  entry.writeUInt32LE(data.length, 8);
  entry.writeUInt32LE(offset, 12);
  offset += data.length;
  return entry;
});

const icoBuffer = Buffer.concat([header, ...dirEntries, ...frames.map((f) => f.data)]);
const icoPath = path.join(outDir, "icon.ico");
fs.writeFileSync(icoPath, icoBuffer);
console.log(`Generated ${icoPath} (${icoBuffer.length} bytes) and ${pngPath}`);
