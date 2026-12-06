import { lang } from './i18n';
import { pickFresh } from './seen';
import type { ChoiceQuestion, Level } from './types';

/** Our own trivia bank: [id, theme, difficulty 1–3]. Texts per language live in separate files. */
type Meta = [string, string, 1 | 2 | 3];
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
/** Most questions from one theme in a mix. */
const MAX_PER_THEME = 3;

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
  const ranked = pickFresh(pool, pool.length, (m) => m[0], 'trivia', (m) => (m[2] === main ? 0 : 0.9));
  const perTheme = new Map<string, number>();
  const cap = themes.length > 1 ? MAX_PER_THEME : count;
  const out: Meta[] = [];
  for (const m of ranked) {
    if (out.length >= count) break;
    if ((perTheme.get(m[1]) ?? 0) >= cap) continue;
    perTheme.set(m[1], (perTheme.get(m[1]) ?? 0) + 1);
    out.push(m);
  }
  for (const m of ranked) if (out.length < count && !out.includes(m)) out.push(m);
  return out.map(([id]) => {
    const t = texts[id];
    const order = shuffled(4);
    return { text: t[0], options: order.map((k) => t[1 + k]), answer: order.indexOf(0), t: id, o: order };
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
