import { lang } from './i18n';
import { pickFresh, SPORTY } from './seen';
import type { ChoiceQuestion, Level } from './types';
import { REGIONAL, REGIONAL_FROM } from './regional';

/** Our own trivia bank: [id, theme, difficulty 1–3]. Texts per language live in separate files. */
type Meta = [string, string, 1 | 2 | 3, string?];
/** [question, right answer, wrong, wrong, wrong] */
type Texts = Record<string, [string, string, string, string, string]>;

const BASE = import.meta.env.BASE_URL;
const cache = new Map<string, Promise<unknown>>();
function get<T>(path: string): Promise<T> {
  if (!cache.has(path))
    cache.set(
      path,
      fetch(`${BASE}${path}`).then((r) => {
        if (!r.ok) throw new Error('Could not load trivia questions. Please try again.');
        return r.json();
      }),
    );
  return cache.get(path) as Promise<T>;
}
const loadMeta = () => get<Meta[]>('data/trivia/meta.json');
export const loadTexts = (l = lang()) => get<Texts>(`data/trivia/${l}.json`);

/** Difficulties per level: the first one is preferred, the second mixed in. */
const DIFF: [number, number][] = [[1, 1], [1, 1], [1, 2], [2, 1], [2, 3], [3, 2], [3, 3]];
/** A mix is asked in blocks of one theme each: sizes per number of questions. */
function blockSizes(count: number): number[] {
  const sizes: number[] = [];
  let left = count;
  while (left > 0) {
    // 3s and 2s, never a lonely 1
    const s = left === 4 || left === 2 ? 2 : left === 3 || left === 5 ? 3 : Math.random() < 0.5 ? 2 : 3;
    sizes.push(Math.min(s, left));
    left -= s;
  }
  return sizes;
}

const shuffled = (n: number) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Picks `count` questions from these themes, fresh ones first. */
export async function pickTrivia(themes: string[], level: Level, count: number): Promise<ChoiceQuestion[]> {
  const [meta, texts] = await Promise.all([loadMeta(), loadTexts()]);
  const [main, side] = DIFF[level];
  let pool = meta.filter((m) => themes.includes(m[1]) && (m[2] === main || m[2] === side));
  if (pool.length < count) pool = meta.filter((m) => themes.includes(m[1]));
  // Fresh and right difficulty first; then cap each theme so a mix stays mixed
  // Local knowledge (one country's league, parliament, TV…): not before Platinum, then one per round at most
  if (level < REGIONAL_FROM) pool = pool.filter((m) => !REGIONAL.has(m[0]));
  let regional = 0;
  const ranked = pickFresh(pool, pool.length, (m) => m[0], 'trivia', (m) => (m[2] === main ? 0 : 0.9)).filter(
    (m) => !REGIONAL.has(m[0]) || regional++ < 1,
  );
  let out: Meta[] = [];
  if (themes.length > 1) {
    // Blocks: themes in the order their freshest question comes up, each with its best questions
    const byTheme = new Map<string, Meta[]>();
    for (const m of ranked) byTheme.set(m[1], [...(byTheme.get(m[1]) ?? []), m]);
    const order = [...byTheme.keys()];
    for (const size of blockSizes(count)) {
      // one block per theme, and sport and football share one block between them
      const fam = (x: string) => (SPORTY.has(x) ? 'sport' : x);
      const th = order.find((x) => (byTheme.get(x)?.length ?? 0) >= size && !out.some((m) => fam(m[1]) === fam(x)));
      if (!th) break;
      out.push(...byTheme.get(th)!.slice(0, size));
    }
  }
  if (out.length < count) out = ranked.slice(0, count);
  return out.map(([id, th]) => {
    const t = texts[id];
    const order = shuffled(4);
    return { text: t[0], options: order.map((k) => t[1 + k]), answer: order.indexOf(0), t: id, o: order, th };
  });
}

/** Shows bank questions in the viewer's language (a duel partner may have built them in another). */
export async function localizeQuestions(qs: ChoiceQuestion[]): Promise<ChoiceQuestion[]> {
  if (!qs.some((q) => q.t)) return qs;
  const texts = await loadTexts().catch(() => null);
  if (!texts) return qs;
  return qs.map((q) => {
    const t = q.t ? texts[q.t] : undefined;
    if (!t || !q.o) return q;
    return { ...q, text: t[0], options: q.o.map((k) => t[1 + k]) };
  });
}
