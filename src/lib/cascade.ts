import { lang } from './i18n';
import { pickFresh, recency } from './seen';
import type { CascadeStep, Level } from './types';

/** A Cascade set: answers are [en, de, es, ...more accepted spellings]. */
export interface CascadeSet {
  id: string;
  th: string;
  diff: 1 | 2 | 3;
  q: { en: string; de: string; es: string };
  a: string[][];
}

let cache: Promise<CascadeSet[]> | null = null;
export function loadCascade(): Promise<CascadeSet[]> {
  cache ??= fetch(`${import.meta.env.BASE_URL}data/cascade.json`).then((r) => {
    if (!r.ok) throw new Error('Could not load questions. Please try again.');
    return r.json();
  });
  return cache;
}

/** Steps per round: 1, 2, … 6 answers. */
export const CASCADE_STEPS = 6;
/** Preferred and mixed-in difficulty per level. */
const DIFF: [number, number][] = [[1, 1], [1, 1], [1, 2], [2, 1], [2, 3], [3, 2], [3, 3]];
/** Seconds per step: base + per answer (fewer at higher levels). */
export const CASCADE_BASE = 8;
export const CASCADE_PER = [0, 13, 12, 11, 10, 9, 8];

/** Picks one set per step (step k needs at least k answers); mixes spread over themes. */
export async function pickCascade(themes: string[], level: Level): Promise<CascadeStep[]> {
  const all = (await loadCascade()).filter((s) => themes.includes(s.th));
  const [main, side] = DIFF[level];
  const rec = recency('cascade');
  const steps: CascadeStep[] = [];
  const used = new Set<string>();
  const themeCount = new Map<string, number>();
  // Hardest step first: the big sets are the scarce ones
  for (let n = CASCADE_STEPS; n >= 1; n--) {
    const fits = (s: CascadeSet, strict: boolean) =>
      !used.has(s.id) && s.a.length >= n && (!strict || s.diff === main || s.diff === side);
    let pool = all.filter((s) => fits(s, true));
    if (!pool.length) pool = all.filter((s) => fits(s, false));
    if (!pool.length) continue;
    const [s] = pickFresh(pool, 1, (x) => x.id, 'cascade', (x) =>
      // fresh, the right difficulty, and (in a mix) a theme not used yet
      rec(x.id) * 3 + (x.diff === main ? 0 : 0.6) + (themes.length > 1 ? (themeCount.get(x.th) ?? 0) * 2 : 0) + Math.random() * 0.5,
    );
    used.add(s.id);
    themeCount.set(s.th, (themeCount.get(s.th) ?? 0) + 1);
    steps.unshift({ set: s.id, n });
  }
  if (steps.length < CASCADE_STEPS) throw new Error('Not enough Cascade questions yet. Please try another category.');
  return steps;
}

/** The answer's name in the player's language. */
export const answerName = (a: string[]) => a[lang() === 'de' ? 1 : lang() === 'es' ? 2 : 0] || a[0];
