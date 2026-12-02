/**
 * The custom guild logo code of Azeroth Accord, format 2 (ACL2) (docs/specs/wow-guild-logo.md).
 *
 * The same algorithm as tools/logo_code.py in the Accord repository, step by step and with the same numbers: that
 * script is the reference, and AzerothAccord/Data/GuildLogo.lua is the decoder and the renderer. Change the format only
 * there first. No DOM access and no network: it runs in the browser and in Node (scripts/check-guild-logo.mjs).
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
  code: string;
  idx: Cells;
  palette: RGB[];
  width: number;
  colors: number;
  simplified: boolean;
}

export const VERSION = 2;
export const PREFIX = 'ACL2:';
export const MIN_W = 16;
export const MAX_W = 192;
export const MAX_COLORS = 255;
/** convert() takes colours away down to this before it narrows the grid. */
export const MIN_COLORS = 16;
/** Characters of a code: one Accord message holds 16384 bytes. */
export const MAX_CODE = 15000;
/** Textures Accord draws for one logo at most, and the coarsest grid it draws. */
export const MAX_DRAW = 3000;
export const MIN_DRAW = 8;
const SAMPLES = 4;
/** The shield box in the 128 px field texture: x 21-107, y 8-124. */
const BOX_W = 86;
const BOX_H = 116;
/** 'center': the whole image in a smaller box (INNER of the shield's), lifted by LIFT of its height. */
const INNER = 0.72;
const LIFT = 0.05;
const BACKGROUNDS: Record<Background, RGB> = { black: [0, 0, 0], white: [255, 255, 255] };
/** For each pixel row of the box, the pixels cut on each side (44: the row is outside). */
export const ROWS = [44, 44, 44, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2,
  2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 5,
  5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 13, 14, 14, 15, 16, 17, 18, 19, 19, 20, 22, 23, 24, 25, 26,
  28, 29, 30, 32, 34, 35, 37, 39, 41, 44, 44, 44];

export class LogoError extends Error {
  reason: 'detailed';
  constructor(reason: 'detailed') { super(reason); this.reason = reason; }
}

export const height = (w: number) => Math.floor(w * BOX_H / BOX_W + 0.5);

/** Whether cell (x, y) of a w x h grid is inside the shield. */
export function inside(x: number, y: number, w: number, h: number): boolean {
  const cut = ROWS[Math.floor((y + 0.5) * BOX_H / h)];
  const tx = (x + 0.5) * BOX_W / w;
  return cut <= tx && tx <= BOX_W - cut;
}

/** pixels: RGBA bytes (ImageData.data), iw x ih, into a grid w cells wide. */
export function sample(pixels: ArrayLike<number>, iw: number, ih: number, w: number, fit: Fit, bg: Background): Grid {
  const h = height(w);
  const cellW = BOX_W / w, cellH = BOX_H / h;
  const [br, bgc, bb] = BACKGROUNDS[bg] ?? BACKGROUNDS.black;
  const k = fit === 'cover' ? Math.max(BOX_W / iw, BOX_H / ih)
    : fit === 'center' ? Math.min(BOX_W * INNER / iw, BOX_H * INNER / ih)
    : Math.min(BOX_W / iw, BOX_H / ih);
  const ox = (BOX_W - iw * k) / 2, oy = (BOX_H - ih * k) / 2 - (fit === 'center' ? BOX_H * LIFT : 0);
  const n = SAMPLES * SAMPLES;
  const grid: Grid = [];
  for (let cy = 0; cy < h; cy++) {
    const row: (RGB | null)[] = [];
    for (let cx = 0; cx < w; cx++) {
      if (!inside(cx, cy, w, h)) { row.push(null); continue; }
      let sr = 0, sg = 0, sb = 0;
      for (let j = 0; j < SAMPLES; j++) {
        const sy = Math.floor(((cy + (j + 0.5) / SAMPLES) * cellH - oy) / k);
        for (let i = 0; i < SAMPLES; i++) {
          const sx = Math.floor(((cx + (i + 0.5) / SAMPLES) * cellW - ox) / k);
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

/** Python's tuple order. */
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
  const widest = [Math.max(...spans(boxes[0]))];
  while (boxes.length < k) {
    let best = -1, bestSpan = 0;
    widest.forEach((span, i) => { if (span > bestSpan) { best = i; bestSpan = span; } });
    if (best < 0) break;
    const sp = spans(boxes[best]), ch = sp.indexOf(Math.max(...sp));
    const box = boxes[best].slice().sort((a, b) => (a[ch] - b[ch]) || lex(a, b));
    const mid = Math.floor(box.length / 2);
    const lo = box.slice(0, mid), hi = box.slice(mid);
    boxes.splice(best, 1, lo, hi);
    widest.splice(best, 1, Math.max(...spans(lo)), Math.max(...spans(hi)));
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
  const near = new Map<number, number>();
  const palette: RGB[] = [];
  const idx = grid.map((row) => row.map((c) => {
    if (!c) return 0;
    const key = (c[0] << 16) | (c[1] << 8) | c[2];
    let best = near.get(key);
    if (best === undefined) {
      let bd = -1;
      best = 0;
      for (let i = 0; i < pal.length; i++) {
        const p = pal[i], d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2;
        if (bd < 0 || d < bd) { best = i; bd = d; }
      }
      near.set(key, best);
    }
    if (!order.has(best)) { palette.push(pal[best]); order.set(best, palette.length); }
    return order.get(best)!;
  }));
  return { idx, palette };
}

/** The rectangles of a grid: the runs of a row joined with the same run below. */
export function rects(idx: Cells): Rect[] {
  const out: Rect[] = [];
  const w = idx[0].length;
  let open = new Map<number, Rect>();
  for (let y = 0; y < idx.length; y++) {
    const row = idx[y], now = new Map<number, Rect>();
    let x = 0;
    while (x < w) {
      const v = row[x];
      if (v === 0) { x++; continue; }
      let x1 = x;
      while (x1 + 1 < w && row[x1 + 1] === v) x1++;
      const key = x * 65536 + x1 * 256 + v;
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

/** The colour the field takes under the logo: the index most used by the first and last cell inside of each row. */
export function edge(idx: Cells): number {
  const h = idx.length, w = idx[0].length;
  const count = new Map<number, number>();
  for (let y = 0; y < h; y++) {
    let a = -1, b = -1;
    for (let x = 0; x < w; x++) if (inside(x, y, w, h)) { if (a < 0) a = x; b = x; }
    if (a < 0) continue;
    for (const x of a === b ? [a] : [a, b]) {
      const v = idx[y][x];
      if (v) count.set(v, (count.get(v) ?? 0) + 1);
    }
  }
  let best = 0, top = 0;
  for (const [v, n] of [...count].sort((p, q) => p[0] - q[0])) if (n > top) { best = v; top = n; }
  return best;
}

export function adler32(bytes: ArrayLike<number>, n = bytes.length): number {
  let a = 1, b = 0;
  for (let i = 0; i < n; i++) { a = (a + bytes[i]) % 65521; b = (b + a) % 65521; }
  return b * 65536 + a;
}

/** The bytes before compression: header, palette, (index, length) runs, Adler-32. */
export function payload(idx: Cells, palette: RGB[]): Uint8Array {
  const out = [VERSION, idx[0].length, palette.length];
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
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}

/** The code, whatever its length (convert() keeps it within MAX_CODE). */
export async function encode(idx: Cells, palette: RGB[]): Promise<string> {
  return PREFIX + toBase64(await through(payload(idx, palette), new CompressionStream('deflate')));
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * The logo within MAX_CODE: the colours asked, then fewer (x 3/4, down to MIN_COLORS), then a grid 16 cells narrower
 * with the colours asked again. `stop()` true drops the work (a newer request came).
 */
export async function convert(pixels: ArrayLike<number>, iw: number, ih: number, fit: Fit, bg: Background,
  w = MAX_W, colors = MAX_COLORS, stop: () => boolean = () => false): Promise<Result | null> {
  const want = Math.max(MIN_W, Math.min(MAX_W, Math.floor(w)));
  const asked = Math.max(2, Math.min(MAX_COLORS, Math.floor(colors)));
  for (let width = want; width >= MIN_W; width -= 16) {
    const grid = sample(pixels, iw, ih, width, fit, bg);
    let k = asked;
    for (;;) {
      await pause();
      if (stop()) return null;
      const { idx, palette } = quantize(grid, k);
      const code = await encode(idx, palette);
      if (code.length <= MAX_CODE) {
        return { code, idx, palette, width, colors: palette.length, simplified: width < want || k < asked };
      }
      if (k <= MIN_COLORS) break;
      k = Math.max(MIN_COLORS, Math.floor(k * 3 / 4));
    }
  }
  throw new LogoError('detailed');
}

/** Reads a code back (for the self-check; Accord's own decoder is stricter). */
export async function decode(code: string): Promise<{ idx: Cells; palette: RGB[] }> {
  if (!code.startsWith(PREFIX)) throw new Error('prefix');
  const raw = Uint8Array.from(atob(code.slice(PREFIX.length)), (c) => c.charCodeAt(0));
  const b = await through(raw, new DecompressionStream('deflate'));
  const n = b.length - 4;
  const sum = ((b[n] << 24) >>> 0) + (b[n + 1] << 16) + (b[n + 2] << 8) + b[n + 3];
  if (sum !== adler32(b, n)) throw new Error('checksum');
  if (b[0] !== VERSION) throw new Error('version');
  const w = b[1], h = height(w), count = b[2];
  const palette: RGB[] = [];
  for (let i = 0; i < count; i++) palette.push([b[3 + 3 * i], b[4 + 3 * i], b[5 + 3 * i]]);
  const flat: number[] = [];
  for (let i = 3 + 3 * count; i < n; i += 2) for (let j = 0; j < b[i + 1]; j++) flat.push(b[i]);
  if (flat.length !== w * h) throw new Error('size');
  const idx: Cells = [];
  for (let y = 0; y < h; y++) idx.push(flat.slice(y * w, (y + 1) * w));
  return { idx, palette };
}

/** The grid tw cells wide drawn from idx: each cell takes the cell under its centre. */
export function resample(idx: Cells, tw: number): Cells {
  const h = idx.length, w = idx[0].length;
  if (tw >= w) return idx;
  const th = height(tw);
  const out: Cells = [];
  for (let y = 0; y < th; y++) {
    const src = idx[Math.floor((y + 0.5) * h / th)];
    const row: number[] = [];
    for (let x = 0; x < tw; x++) row.push(src[Math.floor((x + 0.5) * w / tw)]);
    out.push(row);
  }
  return out;
}

/** What Accord draws for a shield `px` physical pixels wide: at most a cell a pixel, at most MAX_DRAW rectangles. */
export function level(idx: Cells, px: number): { grid: Cells; rects: Rect[] } {
  let tw = Math.max(MIN_DRAW, Math.min(idx[0].length, Math.floor(px)));
  for (;;) {
    const grid = resample(idx, tw);
    const rs = rects(grid);
    if (rs.length <= MAX_DRAW || tw <= MIN_DRAW) return { grid, rects: rs };
    tw = Math.max(MIN_DRAW, Math.floor(tw * 0.85));
  }
}

/**
 * The rectangles Accord draws for an emblem `size` units square at `scale` physical pixels a unit, in physical pixels
 * (GuildLogo.Placed times scale): [x, y, w, h, index].
 */
export function placed(idx: Cells, size: number, scale = 1): Rect[] {
  const bx = size * 21 / 128, by = size * 8 / 128, bw = size * 86 / 128, bh = size * 116 / 128;
  const { grid } = level(idx, bw * scale);
  const tw = grid[0].length, th = grid.length;
  const cw = bw / tw, ch = bh / th;
  const snap = (v: number) => Math.floor(v * scale + 0.5);
  return rects(grid).map(([x, y, w, h, v]): Rect => {
    const l = snap(bx + x * cw), r = snap(bx + (x + w) * cw);
    const t = snap(by + y * ch), b = snap(by + (y + h) * ch);
    return [l, t, r - l, b - t, v];
  }).filter((r) => r[2] > 0 && r[3] > 0);
}
