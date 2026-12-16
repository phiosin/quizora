import { BANK_TIME, localizeBanks, pickBank, pickNumbers, pickPairs, pickRanks, type BankGame } from './banks';
import { localizeOdd, pickOdd } from './odd';
import { NATIONAL_SETS, REGIONAL_EVENTS, REGIONAL_FROM } from './regional';
import { localizeImages, pickImages } from './images';
import { MUSIC_SNIPPET, MUSIC_TIME, pickMusic } from './music';
import { CASCADE_BASE, CASCADE_PER, pickCascade } from './cascade';
import { CATEGORIES, catById, shuffle, type Category } from './categories';
import { CAPITAL_REGIONS, regionsFor, type Region } from './regions';
import { funKey, HISTORY } from './stories';
import { pickFresh, recency } from './seen';
import { localizeQuestions, pickTrivia } from './trivia';
import { lang, nameOf, t } from './i18n';
import type { ChoiceQuestion, ChronoEvent, Level, MapData, MapItem, MapSpec, PathPuzzle, RoundSpec } from './types';

const BASE = import.meta.env.BASE_URL;
const cache = new Map<string, Promise<unknown>>();

function fetchJson<T>(path: string): Promise<T> {
  if (!cache.has(path)) {
    cache.set(
      path,
      fetch(`${BASE}${path}`).then((r) => {
        if (!r.ok) throw new Error(`Could not load ${path}`);
        return r.json();
      }),
    );
  }
  return cache.get(path) as Promise<T>;
}

export const loadMap = (id: string) => fetchJson<MapData>(`data/maps/${id}.json`);

/** Chrono events with title and subtitle in the current language. */
export const loadChrono = () =>
  fetchJson<ChronoEvent[]>('data/chrono.json').then((all) =>
    lang() === 'en' ? all : all.map((e) => (e.tr?.[lang() as 'de' | 'es'] ? { ...e, title: e.tr[lang() as 'de' | 'es']![0], sub: e.tr[lang() as 'de' | 'es']![1] } : e)),
  );
const loadBorders = () => fetchJson<Record<string, string[]>>('data/borders.json');

/** Land neighbours, limited to countries drawn on this map. */
export async function loadGraph(map: MapData): Promise<Map<string, string[]>> {
  const borders = await loadBorders();
  const ids = new Set(map.items.map((i) => i.id));
  return new Map(map.items.map((i) => [i.id, (borders[i.id] ?? []).filter((b) => ids.has(b))]));
}

/** Hops from one country to every reachable country (optionally never passing through `avoid`). */
export function distances(graph: Map<string, string[]>, from: string, avoid?: string): Map<string, number> {
  const d = new Map([[from, 0]]);
  const queue = [from];
  while (queue.length) {
    const x = queue.shift()!;
    for (const n of graph.get(x) ?? []) {
      if (!d.has(n) && n !== avoid) {
        d.set(n, d.get(x)! + 1);
        queue.push(n);
      }
    }
  }
  return d;
}

const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

// ---------------- Chrono order ----------------
// Cards to place per level 1..6 (plus one starting card), seconds per card
const CHRONO_COUNT = [0, 6, 8, 10, 12, 15, 18];
const CHRONO_TIME = [0, 30, 30, 25, 25, 20, 20];
/** Most obscure tier used, minimum years between cards, how tightly cards bunch in time (0 = spread out). */
const CHRONO_TIER = [0, 1, 2, 2, 3, 3, 3];
const CHRONO_GAP = [0, 10, 5, 2, 0, 0, 0];
const CHRONO_BUNCH = [0, 0, 0, 0, 2, 1.4, 1.1];

/** Low levels: famous events far apart. High levels: lesser-known ones, bunched closer together in time. */
async function chronoEvents(set: string, level: Level): Promise<string[]> {
  const all = (await loadChrono()).filter((e) => e.set === set && (level >= REGIONAL_FROM || !REGIONAL_EVENTS.has(e.id)));
  const need = CHRONO_COUNT[level] + 1;
  let pool = all.filter((e) => e.tier <= CHRONO_TIER[level]);
  if (pool.length < need * 1.4) pool = all.filter((e) => e.tier <= Math.min(3, CHRONO_TIER[level] + 1));
  if (CHRONO_BUNCH[level]) {
    const centre = pick(pool).year;
    const keep = Math.max(need + 2, Math.round(need * CHRONO_BUNCH[level]));
    pool = [...pool].sort((a, b) => Math.abs(a.year - centre) - Math.abs(b.year - centre)).slice(0, keep);
  }
  const gap = CHRONO_GAP[level];
  const picked: ChronoEvent[] = [];
  // Events not seen lately come first
  const order = pickFresh(pool, pool.length, (e) => e.id, 'chrono');
  for (const e of order) {
    if (picked.length >= need) break;
    if (picked.some((p) => Math.abs(p.year - e.year) < gap || p.title === e.title)) continue;
    picked.push(e);
  }
  for (const e of shuffle(pool)) if (picked.length < need && !picked.includes(e)) picked.push(e);
  return picked.map((e) => e.id);
}

// ---------------- Border Hop ----------------
/** Routes per Border Hop round: two, so a game never turns into a long map session. */
const PATH_PUZZLES = 2;
/** Most a route may repeat of earlier routes in the same round (share of its in-between countries). */
const MAX_OVERLAP = 0.3;
/** Countries in between, per level (short hops are only a fallback). */
const PATH_LEN: [number, number][] = [[0, 0], [2, 3], [2, 4], [3, 4], [3, 5], [4, 6], [5, 7]];
/** Guesses allowed on top of the shortest route. */
const PATH_SPARE = [0, 4, 3, 3, 2, 2, 1];
const PATH_TIME = [0, 110, 115, 130, 140, 155, 170];
/** Chance per route of a closed country, per level. */
const PATH_AVOID = [0, 0, 0.25, 0.3, 0.35, 0.35, 0.5];
/** Routes (of 2) on a blind map (no outlines), per level: 1 from Gold, both from Diamond. */
const PATH_BLIND = [0, 0, 0, 1, 1, 2, 2];

/**
 * A country on the shortest route to close, so the player has to find a way around it.
 * Prefers countries every shortest route needs; returns the new number of countries in between.
 */
function pickAvoid(graph: Map<string, string[]>, from: string, to: string, via: Set<string>, d: number, maxN: number) {
  const opts: { x: string; n: number }[] = [];
  for (const x of via) {
    if (x === from || x === to) continue;
    const d2 = distances(graph, from, x).get(to);
    if (d2 !== undefined && d2 - 1 <= maxN) opts.push({ x, n: d2 - 1 });
  }
  const critical = opts.filter((o) => o.n > d - 1);
  return (critical.length ? pick(critical) : opts.length ? pick(opts) : null);
}

interface Candidate {
  from: string;
  to: string;
  n: number;
  /** Countries on some shortest route between them (ends included). */
  via: Set<string>;
}

/** Drawn area of a map item (absolute M/L path, shoelace per ring). */
function itemArea(d: string): number {
  let total = 0;
  for (const ring of d.split(/[Mm]/)) {
    const pts = ring.replace(/[Zz]/g, '').split('L').map((p) => p.split(',').map(Number)).filter((p) => p.length === 2 && !isNaN(p[0]));
    let a = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % pts.length];
      a += x1 * y2 - x2 * y1;
    }
    total += Math.abs(a) / 2;
  }
  return total;
}

/** Routes in one region, each with the countries a shortest route can use. */
async function candidates(region: Region, level: Level) {
  const map = await loadMap(region.map);
  const graph = await loadGraph(map);
  const members = new Set(region.members ?? map.items.map((i) => i.id));
  const ends = map.items.filter((i) => members.has(i.id) && (graph.get(i.id)?.length ?? 0) > 0).map((i) => i.id);
  const dist = new Map([...graph.keys()].map((a) => [a, distances(graph, a)]));
  const all: Candidate[] = [];
  for (const a of ends)
    for (const b of ends) {
      const d = dist.get(a)!.get(b);
      if (a >= b || d === undefined) continue;
      const via = new Set<string>();
      const db = dist.get(b)!;
      for (const [x, da] of dist.get(a)!) if (da + (db.get(x) ?? 99) === d) via.add(x);
      all.push({ from: a, to: b, n: d - 1, via });
    }
  const [lo, hi] = PATH_LEN[level];
  let pool = all.filter((c) => c.n >= lo && c.n <= hi);
  // Small regions: allow one country shorter, never a direct neighbour
  if (pool.length < 2) pool = all.filter((c) => c.n >= Math.max(1, lo - 1) && c.n <= hi);
  // Size rank of each end in this region (0 = smallest, 1 = biggest): big countries are easier to spot
  const bySize = [...ends].sort((a, b) => area(a) - area(b));
  function area(id: string) {
    return itemArea(map.items.find((i) => i.id === id)?.d ?? '');
  }
  const rankOf = new Map(bySize.map((id, i) => [id, bySize.length > 1 ? i / (bySize.length - 1) : 1]));
  const rank = (id: string) => rankOf.get(id) ?? 0;
  return { map, graph, pool, rank };
}

/** Three routes, each in a different region (other maps first), sharing as few countries as possible. */
async function pathRound(level: Level, theme?: string): Promise<PathPuzzle[]> {
  const regions = shuffle(regionsFor(level));
  const out: PathPuzzle[] = [];
  const usedRegions = new Set<string>();
  const usedMaps = new Set<string>();
  const usedCountries = new Set<string>();
  const usedEnds = new Set<string>();
  const blindSlots = new Set(shuffle([0, 1]).slice(0, PATH_BLIND[level]));
  const rec = recency('path');
  /** Share of a route's in-between countries already used by earlier routes. */
  const overlap = (c: Candidate) => {
    const inner = [...c.via].filter((x) => x !== c.from && x !== c.to);
    return inner.filter((x) => usedCountries.has(x)).length / Math.max(1, inner.length);
  };
  for (let round = 0; round < 3 && out.length < PATH_PUZZLES; round++) {
    // First pass: one region per map; then any unused region; then (few regions at this level) any region again
    for (const region of round === 2 ? shuffle(regions) : regions) {
      if (out.length >= PATH_PUZZLES) break;
      if ((round < 2 && usedRegions.has(region.id)) || (round === 0 && usedMaps.has(region.map))) continue;
      const { map, graph, pool, rank } = await candidates(region, level);
      // Routes share no countries; in the last pass (few regions at this level) the ends must be new
      // and under 30% of the countries in between may come from earlier routes, so it feels fresh
      let fresh = pool.filter((c) =>
        round < 2 ? ![...c.via].some((x) => usedCountries.has(x)) : !usedEnds.has(c.from) && !usedEnds.has(c.to) && overlap(c) < MAX_OVERLAP,
      );
      if (!fresh.length && round === 2) {
        // Nothing that fresh here: take the least repetitive routes
        const ok = pool.filter((c) => !usedEnds.has(c.from) && !usedEnds.has(c.to));
        const best = Math.min(...ok.map(overlap));
        fresh = ok.filter((c) => overlap(c) === best);
      }
      if (!fresh.length) continue;
      // Mostly start and finish in bigger countries (always on a blind map, where small ones are invisible)
      const blind = blindSlots.has(out.length);
      const minRank = blind ? 0.5 : 0.3;
      const roomy = fresh.filter((c) => rank(c.from) >= minRank && rank(c.to) >= minRank);
      const choose = roomy.length ? roomy : fresh;
      const name = new Map(map.items.map((i) => [i.id, i.name]));
      let pz: PathPuzzle | null = null;
      // Sometimes a famous journey, when one fits here
      const hist = pickFresh(
        HISTORY.filter(
          (h) => level >= h.levels[0] && level <= h.levels[1] && name.has(h.from) && name.has(h.to) && !usedCountries.has(h.from) && !usedCountries.has(h.to),
        ),
        1,
        (h) => `h:${h.id}`,
        'path',
      )[0];
      if (hist && (!blind || Math.min(rank(hist.from), rank(hist.to)) >= 0.5) && rec(`h:${hist.id}`) < 0.5 && Math.random() < (theme === 'history' ? 0.9 : theme && theme !== 'geography' ? 0.15 : 0.45)) {
        const d = distances(graph, hist.from).get(hist.to);
        if (d !== undefined && d >= 3) {
          // Famous journeys keep their real route: no closed countries
          pz = { from: hist.from, to: hist.to, guesses: d - 1 + PATH_SPARE[level], story: `@h:${hist.id}`, history: true };
          // Reserve the whole journey, so later routes don't retrace it
          const dt = distances(graph, hist.to);
          for (const [x, da] of distances(graph, hist.from)) if (da + (dt.get(x) ?? 99) === d) usedCountries.add(x);
          usedEnds.add(hist.from).add(hist.to);
        }
      }
      if (!pz) {
        // Countries seen in recent games count against a route
        const c = pickFresh(choose, 1, (x) => `${x.from}-${x.to}`, 'path', (x) => Math.max(rec(x.from), rec(x.to)) * 4)[0];
        const [from, to] = Math.random() < 0.5 ? [c.from, c.to] : [c.to, c.from];
        pz = { from, to, guesses: c.n + PATH_SPARE[level], story: funKey(theme) };
        if (Math.random() < PATH_AVOID[level]) {
          const av = pickAvoid(graph, c.from, c.to, c.via, c.n + 1, PATH_LEN[level][1] + 2);
          if (av) {
            pz.avoid = av.x;
            pz.guesses = av.n + PATH_SPARE[level];
          }
        }
        c.via.forEach((x) => usedCountries.add(x));
        usedEnds.add(c.from).add(c.to);
      }
      // Blind map: no outlines to guess from, one extra guess to make up for it
      if (blind) {
        pz.blind = true;
        if (level < 6) pz.guesses += 1; // Champion: no extra guess
      }
      // A famous journey is named by its story, not by the area it happens to be in
      out.push({ ...pz, map: map.id, region: pz.history ? undefined : region.name });
      usedRegions.add(region.id);
      usedMaps.add(region.map);
    }
  }
  if (out.length < PATH_PUZZLES) throw new Error('Could not build Border Hop routes. Please try again.');
  return out;
}

// ---------------- Maps & capitals ----------------
interface Capital {
  id: string;
  country: string;
  capital: string;
  region: string;
  area: number;
  /** German / Spanish display names of the country; a missing language means the English name is used. */
  names?: { de?: string; es?: string };
  /** German / Spanish display names of the capital (exonyms like Wien / Viena). */
  capitalNames?: { de?: string; es?: string };
}
const loadCapitals = () => fetchJson<Capital[]>('data/capitals.json');

// Round sizes per difficulty level (index 1..6)
const MAP_COUNT = [0, 5, 8, 12, 15, 18, 20];
const LOCATE_COUNT = [0, 5, 8, 10, 12, 14, 16];
const MAP_TIME = [0, 90, 120, 150, 180, 200, 220];
const CHOICE_TIME = [0, 20, 17, 15, 12, 10, 9];
const CHOICE_COUNT = 10;

/** Items of the right difficulty: tiers 1–4, higher levels lean on the harder tiers. */
function poolFor<T extends { tier: number }>(items: T[], level: Level, need: number): T[] {
  const hi = Math.min(4, level);
  const lo = level >= 5 ? 3 : Math.max(1, level - 1);
  let pool = items.filter((x) => x.tier >= lo && x.tier <= hi);
  if (pool.length < need) pool = items.filter((x) => x.tier <= Math.max(hi, 2));
  if (pool.length < need) pool = items;
  return pool;
}

/** Inside a region: well-known places first at low levels, anything goes at high ones. */
function regionPool<T extends { tier: number }>(items: T[], level: Level, need: number): T[] {
  const pool = items.filter((x) => x.tier <= level + 1);
  return pool.length >= need ? pool : items;
}

// Rivers: which tiers are asked per level (tier 4, the small ones, only on Champion), and fewer per round
const RIVER_TIERS = [[], [1], [1, 2], [2], [2, 3], [3], [3, 4]];
const RIVER_COUNT = { 'map-type': [0, 5, 6, 8, 10, 12, 14], 'map-locate': [0, 5, 6, 8, 9, 10, 12] };

/**
 * Rivers drawn on the map: the asked ones plus only the well-known others (no tangle of small streams).
 * undefined = draw everything (country maps).
 */
export function shownItems(map: MapData, spec: MapSpec): Set<string> | undefined {
  if (map.kind !== 'line') return undefined;
  const maxTier = spec.level <= 1 ? 1 : 2;
  return new Set([...spec.items, ...map.items.filter((i) => i.tier <= maxTier).map((i) => i.id)]);
}

/** Tiny countries squeezed between neighbours (Vatican City, Monaco…): too small to tap on a phone. */
const TINY_AREA = 15;
async function tappable(items: MapItem[]): Promise<MapItem[]> {
  const borders = await loadBorders();
  return items.filter((i) => !(i.dot && (borders[i.id] ?? []).length && itemArea(i.d) < TINY_AREA));
}

async function mapRound(cat: Category, level: Level, forceType?: MapSpec['type']): Promise<RoundSpec> {
  const type = forceType ?? (Math.random() < 0.5 ? 'map-type' : 'map-locate');
  let count = (type === 'map-type' ? MAP_COUNT : LOCATE_COUNT)[level];
  // Fixed maps (US states, rivers, and old per-continent categories)
  if (cat.map) {
    const map = await loadMap(cat.map);
    if (map.kind === 'line') {
      count = RIVER_COUNT[type][level];
      let pool = map.items.filter((i) => RIVER_TIERS[level].includes(i.tier));
      if (pool.length < count) pool = map.items.filter((i) => i.tier <= Math.max(...RIVER_TIERS[level]));
      const items = shuffle(pool).slice(0, count);
      return { type, category: cat.id, level, map: map.id, items: items.map((i) => i.id), timeLimit: MAP_TIME[level] };
    }
    const all = type === 'map-locate' ? await tappable(map.items) : map.items;
    const items = shuffle(poolFor<MapItem>(all, level, count)).slice(0, count);
    return { type, category: cat.id, level, map: map.id, items: items.map((i) => i.id), timeLimit: MAP_TIME[level] };
  }
  // Countries: the region depends on the level
  for (const region of shuffle(regionsFor(level).filter((r) => !r.hopOnly))) {
    const map = await loadMap(region.map);
    const members = region.members ? new Set(region.members) : null;
    let inRegion = map.items.filter((i) => !members || members.has(i.id));
    // Finding it means tapping it: leave out the ones too small for a finger
    if (type === 'map-locate') inRegion = await tappable(inRegion);
    if (inRegion.length < count) continue;
    const items = shuffle(regionPool(inRegion, level, count)).slice(0, count);
    return { type, category: cat.id, level, map: map.id, region: region.name, items: items.map((i) => i.id), timeLimit: MAP_TIME[level] };
  }
  throw new Error('No region found for this level.');
}

async function capitalsRound(cat: Category, level: Level): Promise<RoundSpec> {
  const all = await loadCapitals();
  let label: string | undefined;
  let region: Capital[];
  if (cat.region) region = all.filter((c) => c.region === cat.region);
  else {
    const choice = pick(CAPITAL_REGIONS[level]);
    label = choice.name;
    region = choice.regions.length ? all.filter((c) => choice.regions.includes(c.region)) : all;
  }
  // Bigger countries tend to be better known → tier by area.
  const sorted = [...region].sort((a, b) => b.area - a.area);
  const tiered = sorted.map((c, i) => ({ ...c, tier: 1 + Math.floor((i * 4) / sorted.length) }));
  // Without a fixed region, the region already sets the difficulty: stay with better-known countries early on
  const pool = cat.region ? poolFor(tiered, level, CHOICE_COUNT) : regionPool(tiered, Math.min(level, 3) as Level, CHOICE_COUNT);
  const picks = shuffle(pool).slice(0, CHOICE_COUNT);
  const questions: ChoiceQuestion[] = picks.map((c) => {
    const others = shuffle(region.filter((o) => o.id !== c.id)).slice(0, 3);
    const opts = shuffle([c, ...others]);
    return capitalQuestion(c, Math.random() < 0.35, opts);
  });
  return { type: 'choice', category: cat.id, level, region: label, questions, perQuestion: CHOICE_TIME[level] };
}

/** A capitals question in the current language. */
function capitalQuestion(c: Capital, rev: boolean, opts: Capital[]): ChoiceQuestion {
  const country = (x: Capital) => nameOf({ name: x.country, names: x.names });
  const capital = (x: Capital) => nameOf({ name: x.capital, names: x.capitalNames });
  return {
    text: rev ? t('{city} is the capital of…', { city: capital(c) }) : t('What is the capital of {country}?', { country: country(c) }),
    options: opts.map((o) => (rev ? country(o) : capital(o))),
    answer: opts.indexOf(c),
    cap: { id: c.id, rev, opts: opts.map((o) => o.id) },
  };
}

/** Shows a round's questions in the viewer's language (a duel partner may have built it in another). */
export async function localizeChoice(qs: ChoiceQuestion[]): Promise<ChoiceQuestion[]> {
  qs = await localizeQuestions(qs);
  qs = await localizeOdd(qs, t('Which one is the odd one out?'));
  qs = await localizeImages(qs);
  qs = await localizeBanks(qs);
  if (!qs.some((q) => q.cap)) return qs;
  const caps = await loadCapitals().catch(() => null);
  if (!caps) return qs;
  const byId = new Map(caps.map((c) => [c.id, c]));
  return qs.map((q) => {
    if (!q.cap) return q;
    const c = byId.get(q.cap.id);
    const opts = q.cap.opts.map((id) => byId.get(id));
    if (!c || opts.some((o) => !o)) return q;
    return capitalQuestion(c, q.cap.rev, opts as Capital[]);
  });
}

// ---------------- The newer banks (True or False, Quote, Higher or Lower, Flags, Logos, Zoom, Who am I?) ----------------
async function bankRound(catId: string, g: BankGame, level: Level): Promise<RoundSpec> {
  const questions = await pickBank(g, level);
  if (!questions.length) throw new Error('Could not load questions. Please try again.');
  // the faster levels take a little time off
  return { type: 'choice', category: catId, level, questions, perQuestion: Math.max(5, BANK_TIME[g] - (level >= 5 ? 2 : 0)) };
}

// ---------------- Trivia (our own bank, in three languages) ----------------
const TRIVIA_COUNT = 10;
const triviaTime = (level: Level) => CHOICE_TIME[level] + (level >= 5 ? 2 : 5);

async function triviaRound(catId: string, themes: string[], level: Level): Promise<RoundSpec> {
  const questions = await pickTrivia(themes, level, TRIVIA_COUNT);
  return { type: 'choice', category: catId, level, questions, perQuestion: triviaTime(level) };
}

/** Every trivia theme players can pick or strike. */
export const TRIVIA_THEMES = CATEGORIES.filter((c) => c.kind === 'trivia' && c.trivia && !c.hidden);

/** Trivia questions drawn from every theme except the vetoed ones. */
export const triviaMixRound = (vetoed: string[], level: Level) =>
  triviaRound(
    'tr-mix',
    TRIVIA_THEMES.filter((c) => !vetoed.includes(c.id)).map((c) => c.trivia!),
    level,
  );

/** Odd One Out: four things, tap the one that doesn't fit. */
async function oddRound(catId: string, themes: string[], level: Level): Promise<RoundSpec> {
  const questions = await pickOdd(themes, level, t('Which one is the odd one out?'));
  return { type: 'choice', category: catId, level, questions, perQuestion: triviaTime(level) + 3 };
}

/** Image quiz: four pictures (photos, our sketches or formulas), tap the right one. */
async function imageRound(catId: string, themes: string[], level: Level): Promise<RoundSpec> {
  const questions = await pickImages(themes, level);
  return { type: 'choice', category: catId, level, questions, perQuestion: triviaTime(level) + 2 };
}

/** Image quiz over every theme except the vetoed ones. */
export const imageMixRound = (vetoed: string[], level: Level) =>
  imageRound('img-mix', TRIVIA_THEMES.filter((c) => !vetoed.includes(c.id)).map((c) => c.trivia!), level);

/** Odd One Out over every theme except the vetoed ones. */
export const oddMixRound = (vetoed: string[], level: Level) =>
  oddRound('odd-mix', TRIVIA_THEMES.filter((c) => !vetoed.includes(c.id)).map((c) => c.trivia!), level);

/** Cascade: name 1, 2, … 6 answers; themes = trivia slugs. */
export async function cascadeRound(catId: string, themes: string[], level: Level): Promise<RoundSpec> {
  const steps = await pickCascade(themes, level);
  return { type: 'cascade', category: catId, level, steps, base: CASCADE_BASE, perAnswer: CASCADE_PER[level] };
}

/** Cascade over every theme except the vetoed ones (trivia category ids). */
export const cascadeMixRound = (vetoed: string[], level: Level) =>
  cascadeRound(
    'cas-mix',
    TRIVIA_THEMES.filter((c) => !vetoed.includes(c.id)).map((c) => c.trivia!),
    level,
  );

// ---------------- Year guess & Which came first (timeline events) ----------------
const YEAR_COUNT = [0, 5, 6, 6, 7, 7, 8];
const YEAR_TIME = [0, 25, 25, 22, 20, 18, 16];
/** Years off that still count as right, for a recent event (older events get more slack). */
const YEAR_TOL = [0, 30, 20, 12, 8, 5, 3];
const FIRST_COUNT = [0, 8, 10, 10, 12, 12, 14];
const FIRST_TIME = [0, 12, 11, 10, 9, 8, 7];
/** Least years between the two events of a pair (closer = harder). */
const FIRST_GAP = [0, 80, 40, 20, 10, 4, 1];

/** Timeline events for a level: well-known ones first, any set (or one theme's set). */
async function eventPool(level: Level, set?: string): Promise<ChronoEvent[]> {
  // Mixed: world and theme timelines. One country's events only from Platinum, and only the famous ones.
  const all = (await loadChrono()).filter((e) =>
    set
      ? e.set === set
      : NATIONAL_SETS.has(e.set)
        ? level >= REGIONAL_FROM && e.tier === 1
        : level >= REGIONAL_FROM || !REGIONAL_EVENTS.has(e.id),
  );
  const tier = CHRONO_TIER[level];
  const pool = all.filter((e) => e.tier <= tier);
  return pool.length >= 30 ? pool : all;
}

export async function yearRound(level: Level, set?: string): Promise<RoundSpec> {
  const pool = await eventPool(level, set);
  const events = pickFresh(pool, YEAR_COUNT[level], (e) => e.id, 'chrono');
  const now = new Date().getFullYear();
  const tol = events.map((e) => Math.round(YEAR_TOL[level] * (1 + Math.max(0, now - e.year) / 400)));
  // The slider spans about 10× the tolerance, with the answer somewhere in its middle part
  const ranges = events.map((e, k): [number, number] => {
    const width = Math.max(40, tol[k] * 10);
    let lo = Math.round(e.year - width * (0.15 + Math.random() * 0.7));
    let hi = lo + width;
    if (hi > now) [lo, hi] = [now - width, now];
    return [lo, hi];
  });
  return { type: 'year', category: 'year', level, events: events.map((e) => e.id), ranges, tol, perEvent: YEAR_TIME[level] };
}

export async function firstRound(level: Level, set?: string): Promise<RoundSpec> {
  // Fresh events first, so pairs rarely repeat what you've seen lately
  const all = await eventPool(level, set);
  const pool = pickFresh(all, all.length, (e) => e.id, 'chrono');
  const used = new Set<string>();
  const pairs: [string, string][] = [];
  for (const a of pool) {
    if (pairs.length >= FIRST_COUNT[level]) break;
    if (used.has(a.id)) continue;
    // A partner not too far away in time at high levels, never closer than the level's gap
    const maxGap = FIRST_GAP[level] * 25;
    const b = pool.find((x) => !used.has(x.id) && x.id !== a.id && Math.abs(x.year - a.year) >= FIRST_GAP[level] && Math.abs(x.year - a.year) <= maxGap);
    if (!b) continue;
    used.add(a.id).add(b.id);
    pairs.push(Math.random() < 0.5 ? [a.id, b.id] : [b.id, a.id]);
  }
  return { type: 'first', category: 'first', level, pairs, perPair: FIRST_TIME[level] };
}

// ---------------- Sudden death & Blitz (trivia from every theme) ----------------
const SUDDEN_TARGET = [0, 8, 10, 12, 14, 16, 18];
const BLITZ_TARGET = [0, 8, 9, 10, 11, 12, 13];
const BLITZ_TIME = 45;

/** Lots of questions from every theme (blocks of one theme are not needed here). */
async function manyQuestions(level: Level, n: number): Promise<ChoiceQuestion[]> {
  const out: ChoiceQuestion[] = [];
  const seen = new Set<string>();
  for (let k = 0; k < 6 && out.length < n; k++) {
    const r = await triviaMixRound([], Math.min(6, level + Math.floor(k / 2)) as Level);
    if (r.type !== 'choice') break;
    for (const q of r.questions) if (!seen.has(q.t ?? q.text)) (seen.add(q.t ?? q.text), out.push(q));
  }
  return shuffle(out).slice(0, n);
}

export async function suddenRound(level: Level): Promise<RoundSpec> {
  const questions = await manyQuestions(level, SUDDEN_TARGET[level] + 15);
  return { type: 'choice', category: 'sudden', level, questions, perQuestion: triviaTime(level), mode: 'sudden', target: SUDDEN_TARGET[level] };
}

export async function blitzRound(level: Level): Promise<RoundSpec> {
  const questions = await manyQuestions(level, 40);
  return { type: 'choice', category: 'blitz', level, questions, perQuestion: 60, mode: 'blitz', blitzTime: BLITZ_TIME, target: BLITZ_TARGET[level] };
}

/** theme: an arcade theme (trivia slug), so Border Hop missions match it. */
export async function generateRound(categoryId: string, level: Level, forceType?: MapSpec['type'], theme?: string): Promise<RoundSpec> {
  const cat = catById(categoryId);
  if (cat.kind === 'map') return mapRound(cat, level, forceType);
  if (cat.kind === 'capitals') return capitalsRound(cat, level);
  if (cat.kind === 'chrono') {
    const events = await chronoEvents(cat.chrono!, level);
    return { type: 'chrono', category: cat.id, level, events, perCard: CHRONO_TIME[level] };
  }
  if (cat.kind === 'path') {
    const puzzles = await pathRound(level, theme);
    return { type: 'path', category: cat.id, level, map: puzzles[0].map!, puzzles, timeLimit: PATH_TIME[level] };
  }
  if (cat.kind === 'music') {
    const questions = await pickMusic(level);
    return { type: 'music', category: cat.id, level, questions, snippet: MUSIC_SNIPPET[level], perQuestion: MUSIC_TIME[level] };
  }
  if (cat.kind === 'bank') return bankRound(cat.id, cat.bank!, level);
  if (cat.kind === 'number') return { type: 'number', category: cat.id, level, items: await pickNumbers(level, 6), perItem: level >= 5 ? 16 : 20 };
  if (cat.kind === 'rank') return { type: 'rank', category: cat.id, level, sets: await pickRanks(level, 3), perSet: level >= 5 ? 25 : 30 };
  if (cat.kind === 'pairs') return { type: 'pairs', category: cat.id, level, sets: await pickPairs(level, 3), perSet: level >= 5 ? 25 : 30 };
  if (cat.kind === 'year') return yearRound(level);
  if (cat.kind === 'first') return firstRound(level);
  if (cat.kind === 'sudden') return suddenRound(level);
  if (cat.kind === 'blitz') return blitzRound(level);
  if (cat.kind === 'image') return imageRound(cat.id, cat.trivia ? [cat.trivia] : TRIVIA_THEMES.map((c) => c.trivia!), level);
  if (cat.kind === 'odd') return oddRound(cat.id, cat.trivia ? [cat.trivia] : TRIVIA_THEMES.map((c) => c.trivia!), level);
  if (cat.kind === 'cascade') return cat.trivia ? cascadeRound(cat.id, [cat.trivia], level) : cascadeMixRound([], level);
  if (cat.id === 'tr-mix' || !cat.trivia) return triviaMixRound([], level);
  return triviaRound(cat.id, [cat.trivia], level);
}
