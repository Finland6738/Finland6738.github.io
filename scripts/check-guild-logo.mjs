// Cross-check of the guild logo converter (docs/specs/wow-guild-logo.md, section 6): makes Accord's four test images
// again with src/scripts/guild-logo.ts and compares cells, palette, rectangles and edge with the codes written by
// Accord's reference encoder (tools/logo_code.py), then decodes its own code. Exit code 1 on any difference.
import { readFileSync } from 'node:fs';
import * as L from '../src/scripts/guild-logo.ts';

const fixtures = JSON.parse(readFileSync(new URL('./fixtures/guild-logo.json', import.meta.url), 'utf8'));
const ALPHABET = '0123456789abcdefghijklmnopqrstuvw';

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
const cellsOf = (idx) => idx.map((row) => row.map((v) => ALPHABET[v]).join('')).join('');
let bad = 0;
const check = (name, what, ok) => { if (!ok) { bad++; console.log(`  ${name}: ${what} differs`); } };

for (const f of fixtures.samples) {
  const [px, w, h] = f.name.startsWith('star') ? star() : photo();
  const r = L.convert(L.sample(px, w, h, f.fit, f.bg), f.ask);
  check(f.name, 'cells', cellsOf(r.idx) === f.cells);
  check(f.name, 'palette', r.palette.map(hex).join() === f.palette.join());
  check(f.name, 'colors', r.colors === f.colors);
  check(f.name, 'simplified', r.simplified === f.simplified);
  check(f.name, 'rectangles', L.rects(r.idx).length === f.rects);
  check(f.name, 'edge', L.edge(r.idx) === f.edge);
  const code = await L.encode(r.idx, r.palette);
  const back = await L.decode(code);
  check(f.name, 'own code round trip', cellsOf(back.idx) === f.cells && back.palette.map(hex).join() === f.palette.join());
  const ref = await L.decode(f.code);
  check(f.name, 'reference code', cellsOf(ref.idx) === f.cells);
  console.log(`${f.name}: ${r.colors} colours, ${L.rects(r.idx).length} rectangles, ${code.length} characters (reference ${f.code.length})`);
}

console.log(bad ? `${bad} difference(s)` : 'all equal to the reference');
process.exit(bad ? 1 : 0);
