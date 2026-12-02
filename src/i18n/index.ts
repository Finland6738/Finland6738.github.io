import { DEFAULT_LOCALE, LOCALES, type Locale } from './config';

type Dict = { [key: string]: string | Dict };

const modules = import.meta.glob<Dict>('./locales/*.json', { eager: true, import: 'default' });
const dictionaries = Object.fromEntries(
  Object.entries(modules).map(([path, dict]) => [path.match(/([a-z]+)\.json$/)![1], dict]),
) as Record<Locale, Dict>;

function lookup(dict: Dict | undefined, key: string): string | Dict | undefined {
  let node: string | Dict | undefined = dict;
  for (const part of key.split('.')) {
    if (node === undefined || typeof node === 'string') return undefined;
    node = node[part];
  }
  return node;
}

export type Vars = Record<string, string | number>;

export function format(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** Returns a translator for a locale. Missing keys fall back to English, then to the key itself. */
export function useTranslations(locale: Locale) {
  const t = (key: string, vars?: Vars): string => {
    const value = lookup(dictionaries[locale], key) ?? lookup(dictionaries[DEFAULT_LOCALE], key);
    return typeof value === 'string' ? format(value, vars) : key;
  };
  /** A whole subtree, merged over English, for handing strings to client-side scripts. */
  const tree = (key: string): Dict => {
    const base = lookup(dictionaries[DEFAULT_LOCALE], key);
    const local = lookup(dictionaries[locale], key);
    return deepMerge(typeof base === 'object' ? base : {}, typeof local === 'object' ? local : {});
  };
  return Object.assign(t, { tree });
}

function deepMerge(a: Dict, b: Dict): Dict {
  const out: Dict = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const prev = out[k];
    out[k] = typeof v === 'object' && typeof prev === 'object' ? deepMerge(prev, v) : v;
  }
  return out;
}

/** Builds a localized URL path: localePath('it', '/tools/') -> '/it/tools/'. */
export function localePath(locale: Locale, path = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `/${locale}${clean}`;
}

/** Swaps the locale segment of the current path. */
export function switchLocalePath(pathname: string, to: Locale): string {
  const parts = pathname.split('/');
  if ((LOCALES as readonly string[]).includes(parts[1])) parts[1] = to;
  else parts.splice(1, 0, to);
  return parts.join('/') || `/${to}/`;
}

export const localeStaticPaths = () => LOCALES.map((lang) => ({ params: { lang } }));
