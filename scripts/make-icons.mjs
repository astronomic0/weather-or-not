// Draws the app icon (an orange sun behind a cloud) and writes it as PNGs.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

const segment = (px, py, ax, ay, bx, by) => {
  const t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay));
};

/** Colour at a point in a 1024-unit square; null is transparent. */
function sample(x, y) {
  // Rounded square inside the margin macOS icons use.
  const qx = Math.max(Math.abs(x - 512) - 227, 0);
  const qy = Math.max(Math.abs(y - 512) - 227, 0);
  if (Math.hypot(qx, qy) > 185) return null;
  // A light cloud in front of an orange sun.
  const cloud =
    Math.hypot(x - 450, y - 600) < 120 ||
    Math.hypot(x - 580, y - 570) < 150 ||
    Math.hypot(x - 690, y - 620) < 100 ||
    (x > 450 && x < 690 && y > 590 && y < 720);
  if (cloud) return [244, 242, 237];
  if (Math.hypot(x - 600, y - 420) < 130) return [255, 90, 31];
  return [13, 13, 15];
}

function png(size, paint = sample) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0];
      let hits = 0;
      for (let i = 0; i < 9; i++) {
        const c = paint(((x + ((i % 3) + 0.5) / 3) * 1024) / size, ((y + (Math.floor(i / 3) + 0.5) / 3) * 1024) / size);
        if (c) {
          hits++;
          c.forEach((v, k) => (sum[k] += v));
        }
      }
      const at = y * (size * 4 + 1) + 1 + x * 4;
      if (hits) sum.forEach((v, k) => (raw[at + k] = Math.round(v / hits)));
      raw[at + 3] = Math.round((hits / 9) * 255);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** A plain cloud for the menu bar. Black on clear; macOS recolours it to fit the bar. */
function glyph(x, y) {
  const cloud =
    Math.hypot(x - 340, y - 600) < 170 ||
    Math.hypot(x - 520, y - 520) < 210 ||
    Math.hypot(x - 700, y - 610) < 160 ||
    (x > 340 && x < 700 && y > 560 && y < 770);
  return cloud ? [0, 0, 0] : null;
}
writeFileSync('public/trayTemplate.png', png(18, glyph));
writeFileSync('public/trayTemplate@2x.png', png(36, glyph));

for (const [name, size] of [['icon-1024', 1024], ['icon-512', 512], ['icon-192', 192], ['apple-touch-icon', 180]]) {
  writeFileSync(`public/${name}.png`, png(size));
}
