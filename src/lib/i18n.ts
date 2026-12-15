import * as core from './lang/core';
import * as rounds from './lang/rounds';
import * as screens from './lang/screens';

export type Lang = 'en' | 'de' | 'es';
export const LANGS: { id: Lang; name: string; flag: string }[] = [
  { id: 'en', name: 'English', flag: '🇬🇧' },
  { id: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { id: 'es', name: 'Español', flag: '🇪🇸' },
];

const KEY = 'quizora:lang';

function read(): Lang | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'en' || v === 'de' || v === 'es' ? v : null;
  } catch {
    return null;
  }
}

let current: Lang = read() ?? 'en';

/** Has the player picked a language yet? (Asked on the very first screen.) */
export const hasLang = () => read() !== null;
export const lang = () => current;

/** Switches language. The page reloads so every screen picks it up. */
export function setLang(l: Lang, reload = true) {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* ignore */
  }
  current = l;
  document.documentElement.lang = l;
  if (reload) window.location.reload();
}
document.documentElement.lang = current;

const PARTS = [core, screens, rounds];
const DICTS: Record<Lang, Record<string, string>> = {
  en: {},
  de: Object.assign({}, ...PARTS.map((p) => p.de)),
  es: Object.assign({}, ...PARTS.map((p) => p.es)),
};

/**
 * Translates an English UI text. `{name}` placeholders are filled from vars.
 * Missing translations fall back to English.
 */
/** Emoji (incl. flags, variation selectors and joiners) with the spaces around them. */
const EMOJI = /\s*(?:[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}][\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}]*)+\s*/gu;
/** Removes emoji from UI text: the app draws its own icons instead. */
export function noEmoji(s: string): string {
  if (!EMOJI.test(s)) return s;
  EMOJI.lastIndex = 0;
  return s.replace(EMOJI, (m, off: number, all: string) => (off === 0 || off + m.length === all.length ? '' : /\s/.test(m) ? ' ' : ''));
}

/** Translated UI text, without emoji. */
export function t(en: string, vars?: Record<string, string | number>): string {
  return noEmoji(tRaw(en, vars));
}
/** Translated text that keeps its emoji (share messages for WhatsApp and co.). */
export function tRaw(en: string, vars?: Record<string, string | number>): string {
  let s = DICTS[current][en] ?? en;
  if (vars) for (const k in vars) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}

/** Picks the text for the current language from a {en, de, es} record (English as fallback). */
export function pick<T>(m: Partial<Record<Lang, T>> & { en: T }): T {
  return m[current] ?? m.en;
}

/** Plural helper: t1 for 1, tn otherwise; both go through t() with {n}. */
export const tn = (n: number, one: string, many: string, vars?: Record<string, string | number>) =>
  t(n === 1 ? one : many, { n, ...vars });

/** Display name of a map item, country or capital in the current language. */
export const nameOf = (x: { name: string; names?: { de?: string; es?: string } }) =>
  (current !== 'en' && x.names?.[current]) || x.name;
