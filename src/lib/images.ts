import { pick } from './i18n';
import { pickFresh } from './seen';
import type { ChoiceQuestion, Level } from './types';

/** One picture option: a photo (Wikimedia), our own sketch (inline SVG) or a formula card. */
export type ImgOpt = { img: string; wiki: string } | { svg: string } | { formula: string };

/** Image quiz: a[0] is the right picture; the app shuffles. */
export interface ImageQuestion {
  id: string;
  th: string;
  diff: 1 | 2 | 3;
  q: { en: string; de: string; es: string };
  a: ImgOpt[];
}

let cache: Promise<ImageQuestion[]> | null = null;
export function loadImages(): Promise<ImageQuestion[]> {
  cache ??= fetch(`${import.meta.env.BASE_URL}data/images.json`).then((r) => {
    if (!r.ok) throw new Error('Could not load questions. Please try again.');
    return r.json();
  });
  return cache;
}

export const IMAGE_COUNT = 8;
const DIFF: [number, number][] = [[1, 1], [1, 1], [1, 2], [2, 1], [2, 3], [3, 2], [3, 3]];

/** Label of an option (for screen readers and the summary). */
const label = (a: ImgOpt) => ('wiki' in a ? a.wiki : 'formula' in a ? a.formula : '');

/** Question in the current language with its pictures; o[k] = index in the bank's options. */
function imageQuestion(q: ImageQuestion, o: number[]): ChoiceQuestion {
  const pics = o.map((k) => q.a[k]);
  return { text: pick(q.q), options: pics.map(label), answer: o.indexOf(0), pic: q.id, o, th: q.th, pics };
}

/** Picks image questions (stored as ids plus order; pictures are added when the round is shown). */
export async function pickImages(themes: string[], level: Level): Promise<ChoiceQuestion[]> {
  const all = (await loadImages()).filter((q) => themes.includes(q.th));
  const [main, side] = DIFF[level];
  let pool = all.filter((q) => q.diff === main || q.diff === side);
  if (pool.length < IMAGE_COUNT) pool = all;
  const ranked = pickFresh(pool, pool.length, (q) => q.id, 'image', (q) => (q.diff === main ? 0 : 0.8));
  // Mixes: at most 2 per theme, so the round wanders
  const per = new Map<string, number>();
  const chosen: ImageQuestion[] = [];
  for (const q of ranked) {
    if (chosen.length >= IMAGE_COUNT) break;
    if (themes.length > 1 && (per.get(q.th) ?? 0) >= 2) continue;
    per.set(q.th, (per.get(q.th) ?? 0) + 1);
    chosen.push(q);
  }
  for (const q of ranked) if (chosen.length < IMAGE_COUNT && !chosen.includes(q)) chosen.push(q);
  return chosen.map((q) => {
    const o = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    const { text, options, answer, pic, th } = imageQuestion(q, o);
    return { text, options, answer, pic, o, th };
  });
}

/** Adds the pictures and the viewer's language to stored image questions. */
export async function localizeImages(qs: ChoiceQuestion[]): Promise<ChoiceQuestion[]> {
  if (!qs.some((q) => q.pic)) return qs;
  const all = await loadImages();
  const byId = new Map(all.map((q) => [q.id, q]));
  return qs.map((q) => {
    const b = q.pic ? byId.get(q.pic) : undefined;
    return b && q.o ? imageQuestion(b, q.o) : q;
  });
}
