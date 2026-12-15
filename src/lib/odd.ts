import { pick } from './i18n';
import { pickFresh } from './seen';
import type { ChoiceQuestion, Level } from './types';

/** Odd One Out: items[0] is the odd one; the app shuffles. */
export interface OddQuestion {
  id: string;
  th: string;
  diff: 1 | 2 | 3;
  items: { en: string; de: string; es: string }[];
  why: { en: string; de: string; es: string };
  /** What the three have in common, in a few words: fades in halfway through the clock. */
  hint?: { en: string; de: string; es: string };
}

let cache: Promise<OddQuestion[]> | null = null;
export function loadOdd(): Promise<OddQuestion[]> {
  cache ??= fetch(`${import.meta.env.BASE_URL}data/odd.json`).then((r) => {
    if (!r.ok) throw new Error('Could not load questions. Please try again.');
    return r.json();
  });
  return cache;
}

export const ODD_COUNT = 8;
const DIFF: [number, number][] = [[1, 1], [1, 1], [1, 2], [2, 1], [2, 3], [3, 2], [3, 3]];

/** Question in the current language; o = item order (o[k] = index in the bank). */
export function oddQuestion(q: OddQuestion, o: number[], askText: string): ChoiceQuestion {
  return { text: askText, options: o.map((k) => pick(q.items[k])), answer: o.indexOf(0), odd: q.id, o, th: q.th, why: pick(q.why), ...(q.hint ? { hint: pick(q.hint) } : {}) };
}

/** Picks Odd One Out questions; mixes come in theme blocks of two. */
export async function pickOdd(themes: string[], level: Level, askText: string): Promise<ChoiceQuestion[]> {
  const all = (await loadOdd()).filter((q) => themes.includes(q.th));
  const [main, side] = DIFF[level];
  let pool = all.filter((q) => q.diff === main || q.diff === side);
  if (pool.length < ODD_COUNT) pool = all;
  const ranked = pickFresh(pool, pool.length, (q) => q.id, 'odd', (q) => (q.diff === main ? 0 : 0.8));
  let chosen: OddQuestion[] = [];
  if (themes.length > 1) {
    const byTheme = new Map<string, OddQuestion[]>();
    for (const q of ranked) byTheme.set(q.th, [...(byTheme.get(q.th) ?? []), q]);
    for (const [, qs] of byTheme) {
      if (chosen.length >= ODD_COUNT) break;
      chosen.push(...qs.slice(0, 2));
    }
  }
  if (chosen.length < ODD_COUNT) chosen = ranked.slice(0, ODD_COUNT);
  return chosen.slice(0, ODD_COUNT).map((q) => {
    const o = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    return oddQuestion(q, o, askText);
  });
}

/** Shows bank questions in the viewer's language. */
export async function localizeOdd(qs: ChoiceQuestion[], askText: string): Promise<ChoiceQuestion[]> {
  if (!qs.some((q) => q.odd)) return qs;
  const all = await loadOdd().catch(() => null);
  if (!all) return qs;
  const byId = new Map(all.map((q) => [q.id, q]));
  return qs.map((q) => {
    const b = q.odd ? byId.get(q.odd) : undefined;
    return b && q.o ? oddQuestion(b, q.o, askText) : q;
  });
}
