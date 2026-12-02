// Lists keys that are missing from (or extra in) each locale compared to en.json.
import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('../src/i18n/locales/', import.meta.url);
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [`${p}${k}`]));
const en = new Set(flat(JSON.parse(readFileSync(new URL('en.json', dir)))));
let bad = 0;
for (const file of readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'en.json')) {
  const keys = new Set(flat(JSON.parse(readFileSync(new URL(file, dir)))));
  const missing = [...en].filter((k) => !keys.has(k));
  const extra = [...keys].filter((k) => !en.has(k));
  if (missing.length || extra.length) bad++;
  console.log(`${file}: ${missing.length} missing, ${extra.length} extra`);
  missing.forEach((k) => console.log(`  - ${k}`));
  extra.forEach((k) => console.log(`  + ${k}`));
}
process.exit(bad ? 1 : 0);
