// Generates a simple PNG app/tray icon with no dependencies.
// Run: node scripts/make-icon.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function writePng(file, size, draw) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x++) {
      const c = draw(x, y, size);
      const p = row + 1 + x * 4;
      raw[p] = c[0]; raw[p + 1] = c[1]; raw[p + 2] = c[2]; raw[p + 3] = c[3];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, png);
}

function roundedRectSD(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - (hw - r);
  const dy = Math.abs(py - cy) - (hh - r);
  const ax = Math.max(dx, 0), ay = Math.max(dy, 0);
  return Math.sqrt(ax * ax + ay * ay) + Math.min(Math.max(dx, dy), 0) - r;
}

function drawIcon(x, y, size) {
  const u = size / 64;
  const px = x + 0.5, py = y + 0.5;
  // Soft glow behind the pill
  const gd = roundedRectSD(px, py, 32 * u, 32 * u, 22 * u, 22 * u, 22 * u);
  const glow = Math.max(0, 1 - Math.max(0, gd) / (10 * u));
  const glowA = glow * glow * 0.30;
  // Black pill
  const pill = roundedRectSD(px, py, 32 * u, 32 * u, 26 * u, 14 * u, 14 * u);
  const aa = Math.max(0, Math.min(1, 0.5 - pill / (1.2 * u)));
  // A small lens dot in the middle
  const lens = Math.sqrt((px - 32 * u) ** 2 + (py - 32 * u) ** 2) - 3.2 * u;
  const lensA = Math.max(0, Math.min(1, 0.5 - lens / (1.0 * u)));
  // Glow colour (blue) then dark pill composited over
  let r = 92, g = 150, b = 255, a = glowA;
  // Pill colour: near-black with slight blue at the bottom
  const pillR = 12, pillG = 14, pillB = 20;
  a = aa + a * (1 - aa);
  if (a > 0) {
    r = (pillR * aa + r * glowA * (1 - aa)) / a;
    g = (pillG * aa + g * glowA * (1 - aa)) / a;
    b = (pillB * aa + b * glowA * (1 - aa)) / a;
  }
  // Lens
  if (lensA > 0) {
    const la = lensA;
    const lr = 70, lg = 110, lb = 190;
    a = la + a * (1 - la);
    r = (lr * la + r * a * (1 - la)) / a;
    g = (lg * la + g * a * (1 - la)) / a;
    b = (lb * la + b * a * (1 - la)) / a;
  }
  return [Math.round(r), Math.round(g), Math.round(b), Math.round(a * 255)];
}

writePng(path.join(__dirname, '..', 'assets', 'icon.png'), 64, drawIcon);
writePng(path.join(__dirname, '..', 'assets', 'icon@2x.png'), 128, drawIcon);
console.log('icons written');
