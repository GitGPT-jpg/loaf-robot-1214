// Loaf Achieved: a flour-dusted kitchen robot hoists its first lopsided
// sourdough. Pure Node raster drawing -> /output/entry.png (1024x1024).
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SCENE = {
  width: 1024, height: 1024,
  robotX: 512, headY: 430, headR: 168,
  boardY: 252, loafTilt: -0.16, // the loaf leans, heroically
  banner: "LOAF ACHIEVED!",
};
const PALETTE = {
  wallTop: [255, 236, 205], wallBot: [252, 205, 160],
  counter: [176, 116, 72], counterDark: [146, 90, 54],
  robot: [94, 190, 184], robotDark: [58, 140, 140], robotLight: [168, 226, 218],
  apron: [255, 252, 244], flour: [255, 255, 255],
  crust: [196, 118, 52], crustDark: [150, 80, 34], crumb: [246, 205, 140],
  cheek: [250, 150, 140], ink: [52, 44, 48], eyeGlow: [255, 214, 90],
  wood: [205, 150, 95], red: [214, 84, 74], leaf: [110, 170, 100],
};
type RGB = number[];
function validateScene(): void {
  if (SCENE.width !== 1024 || SCENE.height !== 1024) throw new Error("canvas must be 1024x1024");
  if (!SCENE.banner || SCENE.banner.length > 20) throw new Error("banner");
  for (const c of Object.values(PALETTE)) {
    if (c.length !== 3 || c.some((v) => v < 0 || v > 255)) throw new Error("palette");
  }
}
validateScene();

const W = SCENE.width, H = SCENE.height;
const px = new Uint8Array(W * H * 3);
function set(x: number, y: number, c: RGB, a = 1): void {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = px[i] * (1 - a) + c[0] * a;
  px[i + 1] = px[i + 1] * (1 - a) + c[1] * a;
  px[i + 2] = px[i + 2] * (1 - a) + c[2] * a;
}
function rect(x0: number, y0: number, x1: number, y1: number, c: RGB, a = 1): void {
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, y1); y++)
    for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, x1); x++) set(x, y, c, a);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1, rot = 0): void {
  const cos = Math.cos(rot), sin = Math.sin(rot), R = Math.max(rx, ry);
  for (let y = Math.floor(cy - R); y <= cy + R; y++)
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x - cx, dy = y - cy;
      const u = (dx * cos + dy * sin) / rx, v = (-dx * sin + dy * cos) / ry;
      if (u * u + v * v <= 1) set(x, y, c, a);
    }
}
function rrect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB, a = 1): void {
  for (let y = Math.floor(y0); y < y1; y++)
    for (let x = Math.floor(x0); x < x1; x++) {
      const qx = Math.max(x0 + r - x, 0, x - (x1 - r));
      const qy = Math.max(y0 + r - y, 0, y - (y1 - r));
      if (qx * qx + qy * qy <= r * r) set(x, y, c, a);
    }
}
function thickLine(x0: number, y0: number, x1: number, y1: number, w: number, c: RGB, a = 1): void {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2, w / 2, c, a);
  }
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number, w: number, c: RGB): void {
  for (let t = a0; t <= a1; t += 0.01) ellipse(cx + r * Math.cos(t), cy + r * Math.sin(t), w / 2, w / 2, c);
}
function poly(pts: number[][], c: RGB, a = 1): void {
  const ys = pts.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) xs.push(x0 + ((y - y0) / (y1 - y0)) * (x1 - x0));
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) rect(xs[i], y, xs[i + 1], y + 1, c, a);
  }
}
// Deterministic pseudo-random for flour dust (same picture every run).
let seed = 1234567;
const rnd = (): number => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

// --- kitchen backdrop ---
for (let y = 0; y < H; y++) {
  const t = y / H;
  const c = PALETTE.wallTop.map((v, i) => v + (PALETTE.wallBot[i] - v) * t);
  rect(0, y, W, y + 1, c);
}
// arched window with morning light, left
rrect(70, 110, 300, 470, 110, [255, 248, 220]);
rrect(92, 132, 278, 448, 92, [186, 226, 240]);
ellipse(225, 215, 42, 42, [255, 224, 130]);
rect(178, 132, 192, 448, [255, 248, 220]);
rect(92, 278, 278, 292, [255, 248, 220]);
ellipse(130, 420, 60, 26, PALETTE.leaf, 0.8); ellipse(240, 432, 55, 24, PALETTE.leaf, 0.8);
// shelf with jars, right
rect(724, 300, 970, 320, PALETTE.wood);
for (const [jx, jc] of [[745, PALETTE.red], [815, PALETTE.eyeGlow], [885, PALETTE.robot]] as [number, RGB][]) {
  rrect(jx, 228, jx + 56, 300, 12, [255, 252, 244, 0] as unknown as RGB, 0.0);
  rrect(jx, 228, jx + 56, 300, 12, jc, 0.85);
  rect(jx + 4, 214, jx + 52, 230, PALETTE.wood);
}
rect(724, 470, 970, 490, PALETTE.wood);
ellipse(790, 435, 38, 38, PALETTE.red); ellipse(880, 440, 34, 34, PALETTE.crust);
thickLine(790, 400, 790, 382, 8, PALETTE.leaf); thickLine(880, 408, 880, 392, 8, PALETTE.leaf);
// hanging lamp
thickLine(512, 0, 512, 66, 6, PALETTE.ink);
poly([[452, 128], [572, 128], [540, 64], [484, 64]], PALETTE.red);
ellipse(512, 140, 26, 18, PALETTE.eyeGlow);
ellipse(512, 430, 430, 400, [255, 240, 200], 0.16);
// counter
rect(0, 820, W, H, PALETTE.counter);
rect(0, 820, W, 846, PALETTE.counterDark);
for (let i = 0; i < 7; i++) rect(0, 880 + i * 22, W, 882 + i * 22, PALETTE.counterDark, 0.35);

// --- flour clouds behind the robot ---
for (const [cx, cy, r] of [[300, 560, 70], [724, 540, 80], [350, 330, 46], [690, 320, 52], [512, 640, 90]] as number[][])
  ellipse(cx, cy, r, r * 0.62, PALETTE.flour, 0.5);

// --- robot body ---
const X = SCENE.robotX;
ellipse(X, 880, 235, 46, [120, 70, 40], 0.35); // shadow
rrect(X - 150, 560, X + 150, 850, 70, PALETTE.robot);
rrect(X - 150, 560, X + 150, 850, 70, PALETTE.robotDark, 0.0);
ellipse(X - 70, 640, 90, 130, PALETTE.robotLight, 0.55);
// apron
poly([[X - 108, 600], [X + 108, 600], [X + 132, 845], [X - 132, 845]], PALETTE.apron);
rect(X - 108, 600, X + 108, 622, PALETTE.red);
rrect(X - 52, 720, X + 52, 800, 16, [240, 232, 214]);
arc(X, 760, 30, 0.15 * Math.PI, 0.85 * Math.PI, 7, PALETTE.crust); // little loaf emblem
// feet
ellipse(X - 92, 862, 62, 26, PALETTE.robotDark); ellipse(X + 92, 862, 62, 26, PALETTE.robotDark);

// --- arms hoisting the board ---
thickLine(X - 138, 620, X - 238, 430, 54, PALETTE.robot);
thickLine(X + 138, 620, X + 238, 430, 54, PALETTE.robot);
thickLine(X - 238, 430, X - 205, 300, 48, PALETTE.robot);
thickLine(X + 238, 430, X + 205, 300, 48, PALETTE.robot);
ellipse(X - 205, 292, 34, 34, PALETTE.robotDark);
ellipse(X + 205, 292, 34, 34, PALETTE.robotDark);

// --- head ---
ellipse(X, SCENE.headY, SCENE.headR, 150, PALETTE.robot);
ellipse(X - 58, SCENE.headY - 58, 86, 62, PALETTE.robotLight, 0.7);
rrect(X - 128, SCENE.headY - 92, X + 128, SCENE.headY + 96, 64, [38, 52, 64]); // face screen
// one glowing eye squinting with pride, one happy wink
ellipse(X - 56, SCENE.headY - 18, 30, 34, PALETTE.eyeGlow);
ellipse(X - 56, SCENE.headY - 12, 13, 16, PALETTE.ink);
ellipse(X - 64, SCENE.headY - 28, 7, 7, PALETTE.flour);
ellipse(X - 56, SCENE.headY - 46, 34, 18, [38, 52, 64]); // proud squinting lid
arc(X - 56, SCENE.headY - 30, 30, 1.1 * Math.PI, 1.9 * Math.PI, 8, PALETTE.eyeGlow);
arc(X + 58, SCENE.headY - 6, 30, 1.15 * Math.PI, 1.85 * Math.PI, 11, PALETTE.eyeGlow);
// proud open smile
arc(X, SCENE.headY + 28, 42, 0.12 * Math.PI, 0.88 * Math.PI, 12, PALETTE.flour);
ellipse(X - 92, SCENE.headY + 38, 24, 15, PALETTE.cheek, 0.9);
ellipse(X + 92, SCENE.headY + 38, 24, 15, PALETTE.cheek, 0.9);
// ears + antenna with a tiny wheat sprig
ellipse(X - 172, SCENE.headY, 26, 42, PALETTE.robotDark);
ellipse(X + 172, SCENE.headY, 26, 42, PALETTE.robotDark);
thickLine(X, SCENE.headY - 146, X, SCENE.headY - 196, 10, PALETTE.robotDark);
ellipse(X, SCENE.headY - 208, 16, 16, PALETTE.red);
// chef hat, slipping sideways off one ear (clear of the board)
ellipse(X - 188, SCENE.headY - 96, 84, 46, PALETTE.apron, 1, -0.55);
ellipse(X - 246, SCENE.headY - 140, 50, 42, PALETTE.apron);
ellipse(X - 178, SCENE.headY - 162, 58, 46, PALETTE.apron);
ellipse(X - 112, SCENE.headY - 138, 44, 36, PALETTE.apron);
arc(X - 196, SCENE.headY - 72, 56, 0.2 * Math.PI, 0.8 * Math.PI, 8, [226, 214, 192]);

// --- board + hilariously lopsided loaf ---
const by = SCENE.boardY;
poly([[X - 268, by + 26], [X + 268, by - 14], [X + 252, by + 30], [X - 252, by + 68]], PALETTE.wood);
poly([[X - 268, by + 26], [X + 268, by - 14], [X + 262, by + 2], [X - 262, by + 42]], PALETTE.crumb, 0.5);
thickLine(X - 252, by + 62, X + 252, by + 24, 7, PALETTE.crustDark, 0.55);
// loaf body: fat on the left, sagging to a droop on the right
ellipse(X - 88, by - 52, 172, 100, PALETTE.crustDark, 1, SCENE.loafTilt);
ellipse(X - 88, by - 62, 168, 96, PALETTE.crust, 1, SCENE.loafTilt);
ellipse(X + 96, by - 20, 118, 62, PALETTE.crustDark, 1, 0.28);
ellipse(X + 96, by - 28, 118, 62, PALETTE.crust, 1, 0.28);
ellipse(X + 198, by + 12, 52, 36, PALETTE.crustDark, 1, 0.6); // the droop
ellipse(X + 196, by + 4, 52, 36, PALETTE.crust, 1, 0.6);
ellipse(X - 120, by - 100, 110, 52, PALETTE.crumb, 0.8, SCENE.loafTilt);
// steam wisps off the fresh crust
for (const sx of [X - 150, X - 20, X + 110]) {
  thickLine(sx, by - 168, sx - 12, by - 196, 9, PALETTE.flour, 0.9);
  thickLine(sx - 12, by - 196, sx + 8, by - 224, 8, PALETTE.flour, 0.75);
  thickLine(sx + 8, by - 224, sx - 4, by - 246, 7, PALETTE.flour, 0.55);
}
// scoring slashes
for (let i = 0; i < 4; i++) {
  const sx = X - 170 + i * 78, sy = by - 118 + i * 14;
  thickLine(sx, sy, sx + 44, sy + 26, 13, PALETTE.crumb);
}
// flour dusting on loaf, face, apron, everywhere
for (let i = 0; i < 190; i++) {
  const zone = rnd();
  let cx: number, cy: number;
  if (zone < 0.45) { cx = X - 220 + rnd() * 440; cy = by - 150 + rnd() * 130; }
  else if (zone < 0.65) { cx = X - 165 + rnd() * 330; cy = SCENE.headY - 145 + rnd() * 60; } // dusting on the dome, not the face
  else { cx = X - 140 + rnd() * 280; cy = 590 + rnd() * 260; }
  ellipse(cx, cy, 3 + rnd() * 11, 2 + rnd() * 7, PALETTE.flour, 0.55 + rnd() * 0.45);
}
// one proud flour smear across the cheek
ellipse(X + 84, SCENE.headY + 62, 34, 13, PALETTE.flour, 0.9, -0.35);
ellipse(X - 96, SCENE.headY + 70, 24, 10, PALETTE.flour, 0.85, 0.3);
// a flour handprint on the apron
ellipse(X + 74, 672, 20, 24, PALETTE.flour, 0.95);
for (let i = 0; i < 4; i++) ellipse(X + 52 + i * 15, 640 - (i % 2) * 6, 7, 13, PALETTE.flour, 0.95);
// spilled flour + rolling pin on the counter
ellipse(210, 884, 130, 30, PALETTE.flour, 0.9);
ellipse(820, 896, 110, 26, PALETTE.flour, 0.85);
thickLine(742, 852, 922, 830, 34, PALETTE.wood);
thickLine(712, 856, 748, 851, 16, PALETTE.crustDark);
thickLine(918, 831, 954, 826, 16, PALETTE.crustDark);
// sparkles of triumph
for (const [sx, sy, r] of [[268, 190, 20], [770, 170, 24], [842, 300, 15], [180, 330, 14]] as number[][]) {
  poly([[sx, sy - r], [sx + r * 0.28, sy - r * 0.28], [sx + r, sy], [sx + r * 0.28, sy + r * 0.28],
        [sx, sy + r], [sx - r * 0.28, sy + r * 0.28], [sx - r, sy], [sx - r * 0.28, sy - r * 0.28]], PALETTE.eyeGlow);
}

// --- banner text (tiny 5x7 bitmap font) ---
const FONT: Record<string, string[]> = {
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};
function drawText(text: string, cx: number, cy: number, scale: number, c: RGB): void {
  const w = text.length * 6 * scale - scale;
  let x = cx - w / 2;
  for (const ch of text) {
    const glyph = FONT[ch] ?? FONT[" "];
    for (let gy = 0; gy < 7; gy++)
      for (let gx = 0; gx < 5; gx++)
        if (glyph[gy][gx] === "1") rrect(x + gx * scale, cy + gy * scale, x + (gx + 1) * scale, cy + (gy + 1) * scale, scale * 0.32, c);
    x += 6 * scale;
  }
}
rrect(212, 928, 812, 1006, 36, PALETTE.red);
rrect(212, 928, 812, 944, 16, PALETTE.flour, 0.25);
drawText(SCENE.banner, 512, 944, 7, PALETTE.flour);

// --- PNG encode ---
const crcTable = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
console.log(`wrote entry.png ${W}x${H} ${png.length} bytes`);
