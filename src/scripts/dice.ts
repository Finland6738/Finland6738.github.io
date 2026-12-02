import { randInt } from './util';

export interface DiceTerm {
  sign: 1 | -1;
  count: number;
  sides: number;
  keep?: { mode: 'h' | 'l'; n: number };
  rolls: number[];
  kept: number[];
  value: number;
}
export interface RollResult {
  notation: string;
  terms: (DiceTerm | { sign: 1 | -1; constant: number })[];
  total: number;
}

const TERM = /^(\d*)d(\d+|%)(?:k([hl])?(\d+))?$/i;

/** Rolls standard notation: 2d6+3, 1d20-1, 4d6kh3, 2d20kl1, d%. Returns null if invalid. */
export function roll(input: string): RollResult | null {
  const notation = input.replace(/\s+/g, '').toLowerCase();
  if (!notation || notation.length > 80) return null;
  const parts = notation.match(/[+-]?[^+-]+/g);
  if (!parts) return null;
  const terms: RollResult['terms'] = [];
  let total = 0;
  for (const raw of parts) {
    const sign: 1 | -1 = raw.startsWith('-') ? -1 : 1;
    const body = raw.replace(/^[+-]/, '');
    if (/^\d+$/.test(body)) {
      const c = Number(body);
      terms.push({ sign, constant: c });
      total += sign * c;
      continue;
    }
    const m = body.match(TERM);
    if (!m) return null;
    const count = m[1] ? Number(m[1]) : 1;
    const sides = m[2] === '%' ? 100 : Number(m[2]);
    if (count < 1 || count > 100 || sides < 2 || sides > 1000) return null;
    const rolls = Array.from({ length: count }, () => randInt(1, sides));
    let kept = rolls;
    let keep: DiceTerm['keep'];
    if (m[4]) {
      const n = Math.min(Number(m[4]), count);
      keep = { mode: (m[3] as 'h' | 'l') ?? 'h', n };
      const sorted = [...rolls].sort((a, b) => (keep!.mode === 'h' ? b - a : a - b));
      kept = sorted.slice(0, n);
    }
    const value = kept.reduce((a, b) => a + b, 0);
    terms.push({ sign, count, sides, keep, rolls, kept, value });
    total += sign * value;
  }
  return { notation, terms, total };
}

/** Human readable breakdown, e.g. "2d6 [3, 5] + 3". */
export function describe(r: RollResult): string {
  return r.terms
    .map((t, i) => {
      const op = i === 0 ? (t.sign < 0 ? '-' : '') : t.sign < 0 ? ' - ' : ' + ';
      if ('constant' in t) return `${op}${t.constant}`;
      const keepTxt = t.keep ? `k${t.keep.mode}${t.keep.n}` : '';
      return `${op}${t.count}d${t.sides}${keepTxt} [${t.rolls.join(', ')}]`;
    })
    .join('');
}
