import { t } from './i18n';

/**
 * Generations and eras: every question carries the era its knowledge comes from ("t" = timeless), and a
 * player's generation makes their eras come up more often. Nothing is filtered out: other eras just get rarer.
 */
export type Gen = 'z' | 'mill' | 'x' | 'boom' | 'mix';
export type Era = 't' | 'old' | '70s' | '90s' | '00s' | '10s';

export const GENS: { id: Gen; name: string; years: string }[] = [
  { id: 'z', name: t('Gen Z'), years: '1997–2012' },
  { id: 'mill', name: t('Millennial'), years: '1981–1996' },
  { id: 'x', name: t('Gen X'), years: '1965–1980' },
  { id: 'boom', name: t('Boomer'), years: '1946–1964' },
  { id: 'mix', name: t('Mix it up'), years: '' },
];

/**
 * How often an era sits out of a pick, per generation (0 = always in, 0.85 = in one pick in seven).
 * A fixed cost would push items out almost completely, since pools are much bigger than a round.
 */
const SIT_OUT: Record<Gen, Record<Era, number>> = {
  z: { t: 0, '10s': 0, '00s': 0.25, '90s': 0.6, '70s': 0.8, old: 0.9 },
  mill: { t: 0, '10s': 0.2, '00s': 0, '90s': 0, '70s': 0.5, old: 0.8 },
  x: { t: 0, '10s': 0.5, '00s': 0.3, '90s': 0, '70s': 0, old: 0.5 },
  boom: { t: 0, '10s': 0.75, '00s': 0.5, '90s': 0.25, '70s': 0, old: 0 },
  mix: { t: 0, '10s': 0, '00s': 0, '90s': 0, '70s': 0, old: 0 },
};

const KEY = 'quizora:gen';
export function getGen(): Gen | null {
  try {
    return (localStorage.getItem(KEY) as Gen | null) ?? null;
  } catch {
    return 'mix';
  }
}
export const hasGen = () => getGen() !== null;
export function setGen(g: Gen) {
  try {
    localStorage.setItem(KEY, g);
  } catch {
    /* ignore */
  }
}

/** Rounds built for two players (duels, co-op) blend both generations; otherwise it's this phone's. */
let blend: Gen[] | null = null;
export async function withGens<T>(gens: (Gen | null | undefined)[], build: () => Promise<T>): Promise<T> {
  blend = gens.filter((g): g is Gen => !!g);
  try {
    return await build();
  } finally {
    blend = null;
  }
}

const yearEra = (y: number): Era => (y < 1950 ? 't' : y < 1970 ? 'old' : y < 1990 ? '70s' : y < 2000 ? '90s' : y < 2010 ? '00s' : '10s');

/** Extra pick cost of an item from its era (items without one count as timeless). */
export function eraCost(x: unknown): number {
  let era = Array.isArray(x) ? x[3] : x && typeof x === 'object' && 'era' in x ? (x as { era?: unknown }).era : undefined;
  // Timeline events: from their year (older history is school knowledge, so timeless)
  if (era === undefined && x && typeof x === 'object' && 'year' in x && 'set' in x) era = yearEra((x as { year: number }).year);
  if (typeof era !== 'string' || era === 't') return 0;
  const gens = blend && blend.length ? blend : [getGen() ?? 'mix'];
  const p = gens.reduce((s, g) => s + (SIT_OUT[g]?.[era as Era] ?? 0), 0) / gens.length;
  return Math.random() < p ? 3 : 0;
}
