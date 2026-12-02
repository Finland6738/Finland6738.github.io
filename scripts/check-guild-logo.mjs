// Cross-check of the guild emblem tool (docs/specs/wow-guild-logo.md, section 6): makes Accord's test images again with
// src/scripts/guild-logo.ts and compares width, palette, every cell, rectangles and edge with the codes written by
// Accord's reference encoder (tools/logo_code.py), then decodes its own code. Exit code 1 on any difference.
import { readFileSync } from 'node:fs';
import * as L from '../src/scripts/guild-logo.ts';

const fixtures = JSON.parse(readFileSync(new URL('./fixtures/guild-logo.json', import.meta.url), 'utf8'));

// The same pictures as sample_star and sample_photo in tools/logo_code.py.
function star(size = 128) {
  const px = new Uint8ClampedArray(size * size * 4), c = size / 2, pts = [];
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + i * Math.PI / 5, rad = size * (i % 2 === 0 ? 0.42 : 0.17);
    pts.push([c + rad * Math.cos(ang), c + rad * Math.sin(ang)]);
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const X = x + 0.5, Y = y + 0.5;
    let inPoly = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > Y) !== (yj > Y) && X < (xj - xi) * (Y - yi) / (yj - yi) + xi) inPoly = !inPoly;
    }
    const d = Math.hypot(X - c, Y - c);
    px.set(inPoly ? [236, 184, 52, 255] : size * 0.44 <= d && d <= size * 0.48 ? [40, 52, 120, 255] : [0, 0, 0, 0], (y * size + x) * 4);
  }
  return [px, size, size];
}

function photo(w = 160, h = 120) {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 4;
    px[o] = Math.trunc(127 + 127 * Math.sin(x / 9.0) * Math.cos(y / 13.0));
    px[o + 1] = Math.trunc(127 + 127 * Math.sin((x + y) / 17.0));
    px[o + 2] = Math.trunc(127 + 127 * Math.cos(Math.hypot(x - w / 2, y - h / 2) / 6.0));
    px[o + 3] = 255;
  }
  return [px, w, h];
}

const hex = (c) => c.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
const same = (a, b) => a.length === b.length && a.every((row, y) => row.length === b[y].length && row.every((v, x) => v === b[y][x]));
let bad = 0;
const check = (name, what, ok) => { if (!ok) { bad++; console.log(`  ${name}: ${what} differs`); } };
const made = { star: star(), photo: photo() };

for (const f of fixtures.samples) {
  const [px, w, h] = made[f.name.startsWith('star') ? 'star' : 'photo'];
  const ref = await L.decode(f.code);
  const r = await L.convert(px, w, h, f.fit, f.bg, f.ask, f.askColors);
  check(f.name, 'width', r.width === f.width);
  check(f.name, 'cells', same(r.idx, ref.idx));
  check(f.name, 'palette', r.palette.map(hex).join() === f.palette.join());
  check(f.name, 'colors', r.colors === f.colors);
  check(f.name, 'simplified', r.simplified === f.simplified);
  check(f.name, 'rectangles', L.rects(r.idx).length === f.rects);
  check(f.name, 'edge', L.edge(r.idx) === f.edge);
  check(f.name, 'cells checksum', L.adler32(r.idx.flat()) === f.cells);
  const back = await L.decode(r.code);
  check(f.name, 'own code round trip', same(back.idx, r.idx) && back.palette.map(hex).join() === f.palette.join());
  const drawn = L.placed(r.idx, 150, 1).length;
  console.log(`${f.name}: ${r.width}x${L.height(r.width)}, ${r.colors} colours, ${L.rects(r.idx).length} rectangles `
    + `(${drawn} drawn at 150 px), ${r.code.length} characters (reference ${f.code.length})`);
}

console.log(bad ? `${bad} difference(s)` : 'all equal to the reference');
process.exit(bad ? 1 : 0);
