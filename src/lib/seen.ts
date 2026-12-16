import { eraCost } from './era';
/**
 * What this device has played recently, so new rounds prefer fresh questions,
 * events and Border Hop countries. Kept in localStorage, newest last.
 */
export type SeenKind = 'trivia' | 'chrono' | 'path' | 'map' | 'cascade' | 'music' | 'odd' | 'image' | 'bank';

const LIMIT: Record<SeenKind, number> = { trivia: 900, chrono: 400, path: 120, map: 300, cascade: 120, music: 120, odd: 160, image: 200, bank: 1200 };
const key = (k: SeenKind) => `quizora:seen-${k}`;

function read(k: SeenKind): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key(k)) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Recently seen ids; later ones are more recent. */
export function seenList(k: SeenKind): string[] {
  return read(k);
}

/** How recently an id was seen: 0 = never (or long ago), up to 1 = just now. */
export function recency(k: SeenKind): (id: string) => number {
  const list = read(k);
  const pos = new Map(list.map((id, i) => [id, i]));
  return (id) => {
    const i = pos.get(id);
    return i === undefined ? 0 : (i + 1) / list.length;
  };
}

export function markSeen(k: SeenKind, ids: string[]) {
  if (!ids.length) return;
  const fresh = new Set(ids);
  const list = [...read(k).filter((x) => !fresh.has(x)), ...ids].slice(-LIMIT[k]);
  try {
    localStorage.setItem(key(k), JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

/** Sport and football are two of ten themes but felt like more: they come up about half as often. */
export const SPORTY = new Set(['sport', 'football']);
function themeBias(x: unknown): number {
  const th = Array.isArray(x) ? x[1] : x && typeof x === 'object' && 'th' in x ? (x as { th?: unknown }).th : undefined;
  // half of them sit out each pick (a fixed penalty would push them out almost completely)
  return typeof th === 'string' && SPORTY.has(th) && Math.random() < 0.5 ? 3 : 0;
}

/** Questions about women and their achievements (ids w-…) get a small head start. */
const WOMEN = /(^|:)w-/;

/**
 * Picks `n` items, preferring ones not seen lately. `weight` adds a preference
 * (lower is better, e.g. for the right difficulty); randomness keeps it varied.
 */
export function pickFresh<T>(items: T[], n: number, idOf: (x: T) => string, k: SeenKind, weight: (x: T) => number = () => 0): T[] {
  const rec = recency(k);
  return items
    .map((x) => ({ x, s: rec(idOf(x)) * 6 + weight(x) + themeBias(x) + eraCost(x) + (WOMEN.test(idOf(x)) ? -0.4 : 0) + Math.random() * 1.5 }))
    .sort((a, b) => a.s - b.s)
    .slice(0, n)
    .map((e) => e.x);
}
