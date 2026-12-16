import { pick, t } from './i18n';
import { pickFresh } from './seen';
import type { ChoiceQuestion, Level } from './types';

/**
 * The newer question banks that play as multiple choice: True or False, Finish the Quote, Higher or Lower, Flags,
 * Logos, Zoom and Who am I?. Rounds store only ids and option orders (bk), so each player sees their own language.
 */
export type BankGame = 'tf' | 'quote' | 'hilo' | 'flags' | 'logos' | 'zoom' | 'whoami';
type L3 = { en: string; de: string; es: string };

interface TfItem { id: string; th: string; diff: number; s: L3; true: boolean; why: L3 }
interface QuoteItem { id: string; th: string; diff: number; start: L3; end: L3; wrong: L3[]; who: L3 }
interface NumItem { id: string; name: L3; value: number; diff: number }
interface NumSet { id: string; th: string; ask: L3; how: L3; rank: L3; unit: L3; items: NumItem[] }
interface LogoItem { id: string; th: string; diff: number; name: string; img: string; wrong: string[] }
interface WhoItem { id: string; th: string; diff: number; clues: L3[]; answer: L3; wrong: L3[] }
interface Country { id: string; country: string; region: string; names?: { de?: string; es?: string } }
interface ImgItem { id: string; th: string; diff: number; a: { img?: string; wiki?: string }[] }

const cache = new Map<string, Promise<unknown>>();
function load<T>(file: string): Promise<T> {
  if (!cache.has(file))
    cache.set(
      file,
      fetch(`${import.meta.env.BASE_URL}data/${file}`).then((r) => {
        if (!r.ok) throw new Error('Could not load questions. Please try again.');
        return r.json();
      }),
    );
  return cache.get(file) as Promise<T>;
}
export const loadNumbers = () => load<NumSet[]>('numbers.json');

/** Stored with each question: which bank entry, and the option order (o[k] = bank option index, 0 = right). */
export interface BankRef {
  g: BankGame;
  id: string;
  o: number[];
  /** Higher or Lower: the two item ids. Flags: option country ids. */
  ids?: string[];
}

const COUNT: Record<BankGame, number> = { tf: 12, quote: 8, hilo: 10, flags: 10, logos: 10, zoom: 8, whoami: 6 };
/** Seconds per question. */
export const BANK_TIME: Record<BankGame, number> = { tf: 7, quote: 14, hilo: 9, flags: 10, logos: 10, zoom: 12, whoami: 24 };
const DIFF: [number, number][] = [[1, 1], [1, 1], [1, 2], [2, 1], [2, 3], [3, 2], [3, 3]];
const shuffled = (n: number) => [...Array(n).keys()].sort(() => Math.random() - 0.5);
const byDiff = <T extends { diff: number }>(all: T[], level: Level, min: number) => {
  const [a, b] = DIFF[level];
  const pool = all.filter((x) => x.diff === a || x.diff === b);
  return pool.length >= min ? pool : all;
};
const nameOf = (c: Country) => (pick({ en: c.country, de: c.names?.de ?? c.country, es: c.names?.es ?? c.country }));
const fmt = (v: number) => v.toLocaleString(undefined, { maximumFractionDigits: 2 });

/** Builds one question from its stored ref, in the current language. */
async function render(r: BankRef): Promise<ChoiceQuestion | null> {
  const base = { bk: r, th: undefined as string | undefined };
  switch (r.g) {
    case 'tf': {
      const q = (await load<TfItem[]>('truefalse.json')).find((x) => x.id === r.id);
      if (!q) return null;
      return { ...base, th: q.th, text: pick(q.s), options: [t('True'), t('False')], answer: q.true ? 0 : 1, why: pick(q.why) };
    }
    case 'quote': {
      const q = (await load<QuoteItem[]>('quotes.json')).find((x) => x.id === r.id);
      if (!q) return null;
      const opts = [q.end, ...q.wrong];
      return { ...base, th: q.th, text: `${pick(q.start).replace(/\s*…\s*$/, '')} …`, options: r.o.map((k) => pick(opts[k])), answer: r.o.indexOf(0), why: pick(q.who) };
    }
    case 'hilo': {
      const s = (await loadNumbers()).find((x) => x.id === r.id);
      const items = r.ids?.map((id) => s?.items.find((i) => i.id === id));
      if (!s || !items || items.some((i) => !i)) return null;
      const [a, b] = items as NumItem[];
      const unit = pick(s.unit);
      return {
        ...base,
        th: s.th,
        text: pick(s.ask),
        options: [pick(a.name), pick(b.name)],
        answer: a.value >= b.value ? 0 : 1,
        why: `${pick(a.name)}: ${fmt(a.value)} ${unit} · ${pick(b.name)}: ${fmt(b.value)} ${unit}`,
      };
    }
    case 'flags': {
      const [caps, codes] = await Promise.all([load<Country[]>('capitals.json'), load<Record<string, string>>('flags.json')]);
      const byId = new Map(caps.map((c) => [c.id, c]));
      const opts = (r.ids ?? []).map((id) => byId.get(id));
      const right = byId.get(r.id);
      if (!right || opts.some((o) => !o) || !codes[r.id]) return null;
      return {
        ...base,
        th: 'geography',
        text: t('Which country’s flag is this?'),
        img: `https://flagcdn.com/w320/${codes[r.id]}.png`,
        options: (opts as Country[]).map(nameOf),
        answer: r.ids!.indexOf(r.id),
      };
    }
    case 'logos': {
      const q = (await load<LogoItem[]>('logos.json')).find((x) => x.id === r.id);
      if (!q) return null;
      const opts = [q.name, ...q.wrong];
      return { ...base, th: q.th, text: t('Whose logo is this?'), img: q.img, options: r.o.map((k) => opts[k]), answer: r.o.indexOf(0) };
    }
    case 'zoom': {
      const q = (await load<ImgItem[]>('images.json')).find((x) => x.id === r.id);
      if (!q) return null;
      return { ...base, th: q.th, text: t('What are you looking at?'), img: q.a[0].img, zoom: true, options: r.o.map((k) => q.a[k].wiki ?? ''), answer: r.o.indexOf(0) };
    }
    case 'whoami': {
      const q = (await load<WhoItem[]>('whoami.json')).find((x) => x.id === r.id);
      if (!q) return null;
      const opts = [q.answer, ...q.wrong];
      return { ...base, th: q.th, text: t('Who or what am I?'), clues: q.clues.map(pick), options: r.o.map((k) => pick(opts[k])), answer: r.o.indexOf(0) };
    }
  }
}

/** Picks a round's questions for one of the bank games. */
export async function pickBank(g: BankGame, level: Level): Promise<ChoiceQuestion[]> {
  const n = COUNT[g];
  let refs: BankRef[] = [];
  if (g === 'tf' || g === 'quote' || g === 'whoami' || g === 'logos') {
    const file = { tf: 'truefalse.json', quote: 'quotes.json', whoami: 'whoami.json', logos: 'logos.json' }[g];
    const all = byDiff(await load<{ id: string; diff: number }[]>(file), level, n);
    refs = pickFresh(all, n, (x) => `${g}:${x.id}`, 'bank').map((x) => ({ g, id: x.id, o: g === 'tf' ? [0, 1] : shuffled(4) }));
  } else if (g === 'zoom') {
    const all = byDiff(await load<ImgItem[]>('images.json'), level, n).filter((x) => x.a.length >= 4 && x.a.every((o) => o.img && o.wiki));
    refs = pickFresh(all, n, (x) => `zoom:${x.id}`, 'bank').map((x) => ({ g, id: x.id, o: shuffled(4) }));
  } else if (g === 'hilo') {
    const sets = await loadNumbers();
    for (const s of pickFresh(sets, n, (x) => `hilo:${x.id}`, 'bank')) {
      const items = byDiff(s.items, level, 2).sort(() => Math.random() - 0.5);
      const [a, b] = items;
      if (a && b && a.value !== b.value) refs.push({ g, id: s.id, o: [0, 1], ids: [a.id, b.id] });
    }
  } else if (g === 'flags') {
    const [caps, codes] = await Promise.all([load<Country[]>('capitals.json'), load<Record<string, string>>('flags.json')]);
    const have = caps.filter((c) => codes[c.id]);
    // easy levels: bigger, better-known countries first (by area as a rough stand-in)
    const pool = level <= 2 ? have.filter((c) => ((c as unknown as { area?: number }).area ?? 0) > 200000) : have;
    for (const c of pickFresh(pool, n, (x) => `flag:${x.id}`, 'bank')) {
      // wrong options from the same region make it fair but not trivial
      const others = have.filter((x) => x.id !== c.id && x.region === c.region).sort(() => Math.random() - 0.5).slice(0, 3);
      if (others.length < 3) continue;
      const ids = [c.id, ...others.map((x) => x.id)].sort(() => Math.random() - 0.5);
      refs.push({ g, id: c.id, o: [], ids });
    }
  }
  const out = await Promise.all(refs.map(render));
  return out.filter((q): q is ChoiceQuestion => !!q);
}

/** Shows stored bank questions in the viewer's language. */
export async function localizeBanks(qs: ChoiceQuestion[]): Promise<ChoiceQuestion[]> {
  if (!qs.some((q) => q.bk)) return qs;
  return Promise.all(qs.map(async (q) => (q.bk ? ((await render(q.bk).catch(() => null)) ?? q) : q)));
}

/** The seen-ids a round marks (so the next rounds prefer fresh ones). */
export const bankSeenIds = (qs: ChoiceQuestion[]) =>
  qs.flatMap((q) => (q.bk ? [`${q.bk.g === 'flags' ? 'flag' : q.bk.g}:${q.bk.id}`] : []));

// ---------- Close Call, Rank it, Pairs (their own screens) ----------
export interface PairSet { id: string; th: string; diff: number; ask: L3; pairs: [L3, L3][] }
export const loadPairs = () => load<PairSet[]>('pairs.json');
export type { NumSet, NumItem };

/** Close Call: items from different sets, fresh ones first. */
export async function pickNumbers(level: Level, n: number): Promise<{ set: string; id: string }[]> {
  const sets = pickFresh(await loadNumbers(), n, (s) => `close:${s.id}`, 'bank');
  return sets.flatMap((s) => {
    const it = byDiff(s.items, level, 1).sort(() => Math.random() - 0.5)[0];
    return it ? [{ set: s.id, id: it.id }] : [];
  });
}

/** Rank it: sets of five; a share of health sets (protein, calories, vitamins…) so food knowledge comes up. */
export async function pickRanks(level: Level, n: number): Promise<{ set: string; ids: string[] }[]> {
  const all = (await loadNumbers()).filter((s) => s.items.length >= 5);
  const sets = pickFresh(all, n, (s) => `rank:${s.id}`, 'bank', (s) => (s.th === 'health' ? -0.6 : 0));
  return sets.map((s) => ({ set: s.id, ids: byDiff(s.items, level, 5).sort(() => Math.random() - 0.5).slice(0, 5).map((i) => i.id) }));
}

/** Pairs: sets of four pairs. */
export async function pickPairs(level: Level, n: number): Promise<{ id: string; idx: number[] }[]> {
  const all = byDiff(await loadPairs(), level, n).filter((s) => s.pairs.length >= 4);
  return pickFresh(all, n, (s) => `pairs:${s.id}`, 'bank').map((s) => ({ id: s.id, idx: shuffled(s.pairs.length).slice(0, 4) }));
}
