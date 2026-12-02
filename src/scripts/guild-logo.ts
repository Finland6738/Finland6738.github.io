/**
 * The custom guild logo code of Azeroth Accord (docs/specs/wow-guild-logo.md).
 *
 * The same algorithm as tools/logo_code.py in the Accord repository, step by step and with the same numbers: that
 * script is the reference, and AzerothAccord/Data/GuildLogo.lua is the decoder. Change the format only there first.
 * No DOM access and no network: it runs in the browser and in Node (scripts/check-guild-logo.mjs).
 */

export type RGB = [number, number, number];
/** grid[y][x]: the cell's colour inside the shield, null outside. */
export type Grid = (RGB | null)[][];
/** idx[y][x]: 0 outside the shield, 1..n the palette index. */
export type Cells = number[][];
/** [x, y, w, h, index] */
export type Rect = [number, number, number, number, number];
export type Fit = 'contain' | 'cover' | 'center';
export type Background = 'black' | 'white';

export interface Result {
  idx: Cells;
  palette: RGB[];
  colors: number;
  simplified: boolean;
}

export const VERSION = 1;
export const W = 48;
export const H = 56;
export const MAX_COLORS = 32;
export const MAX_RECTS = 640;
export const MAX_CODE = 4000;
export const PREFIX = 'ACL1:';
const SAMPLES = 6;
/** The shield box in the 128 px field texture: x 21-107, y 8-124. */
const BOX_W = 86;
const BOX_H = 116;
const CELL_W = BOX_W / W;
const CELL_H = BOX_H / H;
/** 'center': the whole image in a smaller box (INNER of the shield's), lifted by LIFT of its height (the shield narrows at the bottom). */
const INNER = 0.72;
const LIFT = 0.05;
const BACKGROUNDS: Record<Background, RGB> = { black: [0, 0, 0], white: [255, 255, 255] };
/** Empty cells on each side of each row (the shield's shape). */
export const INSET = [24, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2,
  3, 3, 3, 4, 4, 4, 5, 6, 7, 8, 8, 9, 11, 11, 13, 14, 16, 17, 19, 21, 23, 24];

export class LogoError extends Error {
  reason: 'detailed' | 'long';
  constructor(reason: 'detailed' | 'long') { super(reason); this.reason = reason; }
}

export const inside = (x: number, y: number) => INSET[y] <= x && x <= W - 1 - INSET[y];

/** pixels: RGBA bytes (ImageData.data), iw x ih. */
export function sample(pixels: ArrayLike<number>, iw: number, ih: number, fit: Fit, bg: Background): Grid {
  const [br, bgc, bb] = BACKGROUNDS[bg] ?? BACKGROUNDS.black;
  const k = fit === 'cover' ? Math.max(BOX_W / iw, BOX_H / ih)
    : fit === 'center' ? Math.min(BOX_W * INNER / iw, BOX_H * INNER / ih)
    : Math.min(BOX_W / iw, BOX_H / ih);
  const ox = (BOX_W - iw * k) / 2, oy = (BOX_H - ih * k) / 2 - (fit === 'center' ? BOX_H * LIFT : 0);
  const n = SAMPLES * SAMPLES;
  const grid: Grid = [];
  for (let cy = 0; cy < H; cy++) {
    const row: (RGB | null)[] = [];
    for (let cx = 0; cx < W; cx++) {
      if (!inside(cx, cy)) { row.push(null); continue; }
      let sr = 0, sg = 0, sb = 0;
      for (let j = 0; j < SAMPLES; j++) {
        const sy = Math.floor(((cy + (j + 0.5) / SAMPLES) * CELL_H - oy) / k);
        for (let i = 0; i < SAMPLES; i++) {
          const sx = Math.floor(((cx + (i + 0.5) / SAMPLES) * CELL_W - ox) / k);
          if (sx >= 0 && sx < iw && sy >= 0 && sy < ih) {
            const o = (sy * iw + sx) * 4, a = pixels[o + 3];
            sr += (pixels[o] * a + br * (255 - a)) / 255;
            sg += (pixels[o + 1] * a + bgc * (255 - a)) / 255;
            sb += (pixels[o + 2] * a + bb * (255 - a)) / 255;
          } else {
            sr += br; sg += bgc; sb += bb;
          }
        }
      }
      row.push([Math.floor(sr / n + 0.5), Math.floor(sg / n + 0.5), Math.floor(sb / n + 0.5)]);
    }
    grid.push(row);
  }
  return grid;
}

const lex = (a: RGB, b: RGB) => (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2]);

function spans(box: RGB[]): RGB {
  const lo: RGB = [255, 255, 255], hi: RGB = [0, 0, 0];
  for (const c of box) {
    for (let i = 0; i < 3; i++) {
      if (c[i] < lo[i]) lo[i] = c[i];
      if (c[i] > hi[i]) hi[i] = c[i];
    }
  }
  return [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
}

export function medianCut(colors: RGB[], k: number): RGB[] {
  const boxes = [colors.slice().sort(lex)];
  while (boxes.length < k) {
    let best = -1, bestSpan = 0;
    boxes.forEach((box, i) => {
      const span = Math.max(...spans(box));
      if (span > bestSpan) { best = i; bestSpan = span; }
    });
    if (best < 0) break;
    const sp = spans(boxes[best]), ch = sp.indexOf(Math.max(...sp));
    const box = boxes[best].slice().sort((a, b) => (a[ch] - b[ch]) || lex(a, b));
    const mid = Math.floor(box.length / 2);
    boxes.splice(best, 1, box.slice(0, mid), box.slice(mid));
  }
  return boxes.map((box) => {
    const t = [0, 0, 0];
    for (const c of box) { t[0] += c[0]; t[1] += c[1]; t[2] += c[2]; }
    return t.map((v) => Math.floor(v / box.length + 0.5)) as RGB;
  });
}

export function quantize(grid: Grid, k: number): { idx: Cells; palette: RGB[] } {
  const colors: RGB[] = [];
  for (const row of grid) for (const c of row) if (c) colors.push(c);
  const pal = medianCut(colors, k);
  const order = new Map<number, number>();
  const palette: RGB[] = [];
  const idx = grid.map((row) => row.map((c) => {
    if (!c) return 0;
    let best = 0, bd = -1;
    pal.forEach((p, i) => {
      const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2;
      if (bd < 0 || d < bd) { best = i; bd = d; }
    });
    if (!order.has(best)) { palette.push(pal[best]); order.set(best, palette.length); }
    return order.get(best)!;
  }));
  return { idx, palette };
}

/** A lone cell between two cells of one colour takes that colour. */
export function despeckle(idx: Cells): Cells {
  const out = idx.map((r) => r.slice());
  for (let y = 0; y < H; y++) {
    const row = idx[y];
    for (let x = 1; x < W - 1; x++) {
      if (row[x] !== 0 && row[x - 1] !== 0 && row[x - 1] === row[x + 1] && row[x] !== row[x - 1]) out[y][x] = row[x - 1];
    }
  }
  return out;
}

/** Drops unused palette entries and renumbers in order of first use. */
export function compact(idx: Cells, palette: RGB[]): { idx: Cells; palette: RGB[] } {
  const order = new Map<number, number>();
  const pal: RGB[] = [];
  const out = idx.map((row) => row.map((v) => {
    if (v === 0) return 0;
    if (!order.has(v)) { pal.push(palette[v - 1]); order.set(v, pal.length); }
    return order.get(v)!;
  }));
  return { idx: out, palette: pal };
}

/** The rectangles the addon draws: the runs of a row joined with the same run below. Works for any grid size. */
export function rects(idx: Cells): Rect[] {
  const out: Rect[] = [];
  const w = idx[0].length;
  let open = new Map<string, Rect>();
  for (let y = 0; y < idx.length; y++) {
    const row = idx[y], now = new Map<string, Rect>();
    let x = 0;
    while (x < w) {
      const v = row[x];
      if (v === 0) { x++; continue; }
      let x1 = x;
      while (x1 + 1 < w && row[x1 + 1] === v) x1++;
      const key = `${x}:${x1}:${v}`;
      let r = open.get(key);
      if (r) r[3]++;
      else { r = [x, y, x1 - x + 1, 1, v]; out.push(r); }
      now.set(key, r);
      x = x1 + 1;
    }
    open = now;
  }
  return out;
}

/** The most frequent index of a tally, the lowest on a tie; 0 when empty. */
function most(count: Map<number, number>): number {
  let best = 0, top = 0;
  for (const [v, n] of count) if (n > top || (n === top && v < best)) { best = v; top = n; }
  return best;
}

/** The colour the field takes under the logo: the index most used by the first and last cell of each row. */
export function edge(idx: Cells): number {
  const count = new Map<number, number>();
  for (let y = 0; y < H; y++) {
    if (INSET[y] > W - 1 - INSET[y]) continue;
    for (const v of [idx[y][INSET[y]], idx[y][W - 1 - INSET[y]]]) if (v) count.set(v, (count.get(v) ?? 0) + 1);
  }
  return most(count);
}

/** The 24 x 28 grid of the small sizes: each 2 x 2 block takes its most frequent index, empty under two cells inside. */
export function halfCells(idx: Cells): Cells {
  const out: Cells = [];
  for (let by = 0; by < H / 2; by++) {
    const row: number[] = [];
    for (let bx = 0; bx < W / 2; bx++) {
      const count = new Map<number, number>();
      let n = 0;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const v = idx[2 * by + dy][2 * bx + dx];
        if (v !== 0) { n++; count.set(v, (count.get(v) ?? 0) + 1); }
      }
      row.push(n >= 2 ? most(count) : 0);
    }
    out.push(row);
  }
  return out;
}

/** The pixels the addon draws for an emblem `size` px square: [x, y, w, h, index]. */
export function placed(idx: Cells, size: number): Rect[] {
  const small = size < 64, grid = small ? halfCells(idx) : idx;
  const cols = small ? W / 2 : W, rows = small ? H / 2 : H;
  const bx = size * 21 / 128, by = size * 8 / 128, cw = size * 86 / 128 / cols, ch = size * 116 / 128 / rows;
  const round = (v: number) => Math.floor(v + 0.5);
  return rects(grid).map(([x, y, w, h, v]): Rect => {
    const l = round(bx + x * cw), r = round(bx + (x + w) * cw);
    const t = round(by + y * ch), b = round(by + (y + h) * ch);
    return [l, t, r - l, b - t, v];
  }).filter((r) => r[2] > 0 && r[3] > 0);
}

/** Quantizes to `colors` and simplifies until the logo fits in MAX_RECTS rectangles. */
export function convert(grid: Grid, colors = MAX_COLORS): Result {
  const want = Math.max(2, Math.min(MAX_COLORS, Math.floor(colors || MAX_COLORS)));
  for (let k = want; k >= 2; k--) {
    const q = quantize(grid, k);
    if (rects(q.idx).length <= MAX_RECTS) return { ...q, colors: q.palette.length, simplified: k < want };
    const c = compact(despeckle(q.idx), q.palette);
    if (rects(c.idx).length <= MAX_RECTS) return { ...c, colors: c.palette.length, simplified: true };
  }
  throw new LogoError('detailed');
}

export function adler32(bytes: ArrayLike<number>, n = bytes.length): number {
  let a = 1, b = 0;
  for (let i = 0; i < n; i++) { a = (a + bytes[i]) % 65521; b = (b + a) % 65521; }
  return b * 65536 + a;
}

/** The bytes before compression: header, palette, (index, length) runs, Adler-32. */
export function payload(idx: Cells, palette: RGB[]): Uint8Array {
  const out = [VERSION, W, H, palette.length];
  for (const c of palette) out.push(c[0], c[1], c[2]);
  const flat = idx.flat();
  let i = 0;
  while (i < flat.length) {
    const v = flat[i];
    let n = 1;
    while (i + n < flat.length && flat[i + n] === v && n < 255) n++;
    out.push(v, n);
    i += n;
  }
  const s = adler32(out);
  out.push(Math.floor(s / 16777216) & 255, Math.floor(s / 65536) & 255, Math.floor(s / 256) & 255, s & 255);
  return new Uint8Array(out);
}

async function through(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

/** The code to paste in Accord. Throws LogoError('long') beyond MAX_CODE characters. */
export async function encode(idx: Cells, palette: RGB[]): Promise<string> {
  const code = PREFIX + toBase64(await through(payload(idx, palette), new CompressionStream('deflate')));
  if (code.length > MAX_CODE) throw new LogoError('long');
  return code;
}

/** Reads a code back (for the self-check; Accord's own decoder is stricter). */
export async function decode(code: string): Promise<{ idx: Cells; palette: RGB[] }> {
  if (!code.startsWith(PREFIX)) throw new Error('prefix');
  const raw = Uint8Array.from(atob(code.slice(PREFIX.length)), (c) => c.charCodeAt(0));
  const b = await through(raw, new DecompressionStream('deflate'));
  const n = b.length - 4;
  const sum = ((b[n] << 24) >>> 0) + (b[n + 1] << 16) + (b[n + 2] << 8) + b[n + 3];
  if (sum !== adler32(b, n)) throw new Error('checksum');
  if (b[0] !== VERSION || b[1] !== W || b[2] !== H) throw new Error('header');
  const count = b[3];
  const palette: RGB[] = [];
  for (let i = 0; i < count; i++) palette.push([b[4 + 3 * i], b[5 + 3 * i], b[6 + 3 * i]]);
  const flat: number[] = [];
  for (let i = 4 + 3 * count; i < n; i += 2) for (let j = 0; j < b[i + 1]; j++) flat.push(b[i]);
  if (flat.length !== W * H) throw new Error('size');
  const idx: Cells = [];
  for (let y = 0; y < H; y++) idx.push(flat.slice(y * W, (y + 1) * W));
  return { idx, palette };
}
