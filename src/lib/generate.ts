import { CATEGORIES, catById, shuffle, type Category } from './categories';
import { CAPITAL_REGIONS, regionsFor, type Region } from './regions';
import { funStory, HISTORY } from './stories';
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

export const loadChrono = () => fetchJson<ChronoEvent[]>('data/chrono.json');
const loadBorders = () => fetchJson<Record<string, string[]>>('data/borders.json');

/** Land neighbours, limited to countries drawn on this map. */
export async function loadGraph(map: MapData): Promise<Map<string, string[]>> {
  const borders = await loadBorders();
  const ids = new Set(map.items.map((i) => i.id));
  return new Map(map.items.map((i) => [i.id, (borders[i.id] ?? []).filter((b) => ids.has(b))]));
}

/** Hops from one country to every reachable country. */
export function distances(graph: Map<string, string[]>, from: string): Map<string, number> {
  const d = new Map([[from, 0]]);
  const queue = [from];
  while (queue.length) {
    const x = queue.shift()!;
    for (const n of graph.get(x) ?? []) {
      if (!d.has(n)) {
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
  const all = (await loadChrono()).filter((e) => e.set === set);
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
  for (const e of shuffle(pool)) {
    if (picked.length >= need) break;
    if (picked.some((p) => Math.abs(p.year - e.year) < gap || p.title === e.title)) continue;
    picked.push(e);
  }
  for (const e of shuffle(pool)) if (picked.length < need && !picked.includes(e)) picked.push(e);
  return picked.map((e) => e.id);
}

// ---------------- Border Hop ----------------
const PATH_PUZZLES = 3;
/** Countries in between, per level. */
const PATH_LEN: [number, number][] = [[0, 0], [1, 2], [1, 3], [2, 3], [2, 4], [3, 5], [3, 6]];
const PATH_SPARE = [0, 4, 4, 3, 3, 3, 2];
const PATH_TIME = [0, 150, 160, 180, 200, 220, 240];

async function pathRound(level: Level): Promise<{ map: MapData; region: Region; puzzles: PathPuzzle[] }> {
  // Try regions of this level in random order until one gives enough routes
  for (const region of shuffle(regionsFor(level))) {
    const map = await loadMap(region.map);
    const graph = await loadGraph(map);
    const members = new Set(region.members ?? map.items.map((i) => i.id));
    const ends = map.items.filter((i) => members.has(i.id) && (graph.get(i.id)?.length ?? 0) > 0).map((i) => i.id);
    const all: [string, string, number][] = [];
    for (const a of ends) {
      const d = distances(graph, a);
      for (const b of ends) if (a < b && d.has(b)) all.push([a, b, d.get(b)! - 1]);
    }
    // Prefer the level's route length; small regions may only have shorter ones
    let [lo, hi] = PATH_LEN[level];
    let pairs = all.filter(([, , n]) => n >= lo && n <= hi);
    while (pairs.length < PATH_PUZZLES && lo > 1) {
      lo--;
      pairs = all.filter(([, , n]) => n >= lo && n <= hi);
    }
    const out: PathPuzzle[] = [];
    const used = new Set<string>();
    const name = new Map(map.items.map((i) => [i.id, i.name]));
    // One or two routes from history when one fits this map and level
    const history = shuffle(
      HISTORY.filter((h) => level >= h.levels[0] && level <= h.levels[1] && name.has(h.from) && name.has(h.to)),
    ).slice(0, Math.random() < 0.4 ? 2 : 1);
    for (const h of history) {
      const n = (distances(graph, h.from).get(h.to) ?? 0) - 1;
      if (n < 1) continue;
      used.add(h.from).add(h.to);
      out.push({ from: h.from, to: h.to, guesses: n + PATH_SPARE[level], story: h.text, history: true });
    }
    for (const [a, b, n] of shuffle(pairs)) {
      if (out.length >= PATH_PUZZLES) break;
      if (used.has(a) || used.has(b)) continue;
      used.add(a).add(b);
      const [from, to] = Math.random() < 0.5 ? [a, b] : [b, a];
      out.push({ from, to, guesses: n + PATH_SPARE[level], story: funStory(name.get(from)!, name.get(to)!) });
    }
    if (out.length >= PATH_PUZZLES) return { map, region, puzzles: shuffle(out) };
  }
  throw new Error('Could not build Border Hop routes. Please try again.');
}

// ---------------- Maps & capitals ----------------
interface Capital {
  id: string;
  country: string;
  capital: string;
  region: string;
  area: number;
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

async function mapRound(cat: Category, level: Level, forceType?: MapSpec['type']): Promise<RoundSpec> {
  const type = forceType ?? (Math.random() < 0.5 ? 'map-type' : 'map-locate');
  const count = (type === 'map-type' ? MAP_COUNT : LOCATE_COUNT)[level];
  // Fixed maps (US states, rivers, and old per-continent categories)
  if (cat.map) {
    const map = await loadMap(cat.map);
    const items = shuffle(poolFor<MapItem>(map.items, level, count)).slice(0, count);
    return { type, category: cat.id, level, map: map.id, items: items.map((i) => i.id), timeLimit: MAP_TIME[level] };
  }
  // Countries: the region depends on the level
  for (const region of shuffle(regionsFor(level))) {
    const map = await loadMap(region.map);
    const members = region.members ? new Set(region.members) : null;
    const inRegion = map.items.filter((i) => !members || members.has(i.id));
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
    const reverse = Math.random() < 0.35;
    const right = reverse ? c.country : c.capital;
    const options = shuffle([right, ...others.map((o) => (reverse ? o.country : o.capital))]);
    return {
      text: reverse ? `${c.capital} is the capital of…` : `What is the capital of ${c.country}?`,
      options,
      answer: options.indexOf(right),
    };
  });
  return { type: 'choice', category: cat.id, level, region: label, questions, perQuestion: CHOICE_TIME[level] };
}

// ---------------- Trivia (The Trivia API, free, no key) ----------------
async function triviaRound(catId: string, slugs: string[], level: Level): Promise<RoundSpec> {
  const diff = level <= 2 ? 'easy' : level === 3 ? 'medium' : 'hard';
  const res = await fetch(
    `https://the-trivia-api.com/v2/questions?limit=${CHOICE_COUNT}&categories=${slugs.join(',')}&difficulties=${diff}`,
  );
  if (!res.ok) throw new Error('Could not load trivia questions. Please try again.');
  const data: { question: { text: string }; correctAnswer: string; incorrectAnswers: string[] }[] = await res.json();
  if (!data.length) throw new Error('No trivia questions available right now.');
  const questions = data.map((q) => {
    const options = shuffle([q.correctAnswer, ...q.incorrectAnswers.slice(0, 3)]);
    return { text: q.question.text, options, answer: options.indexOf(q.correctAnswer) };
  });
  return { type: 'choice', category: catId, level, questions, perQuestion: CHOICE_TIME[level] + (level >= 5 ? 0 : 5) };
}

/** Trivia questions drawn from every trivia category except the vetoed ones. */
export const triviaMixRound = (vetoed: string[], level: Level) =>
  triviaRound(
    'tr-mix',
    CATEGORIES.filter((c) => c.kind === 'trivia' && c.trivia && !vetoed.includes(c.id)).map((c) => c.trivia!),
    level,
  );

export async function generateRound(categoryId: string, level: Level, forceType?: MapSpec['type']): Promise<RoundSpec> {
  const cat = catById(categoryId);
  if (cat.kind === 'map') return mapRound(cat, level, forceType);
  if (cat.kind === 'capitals') return capitalsRound(cat, level);
  if (cat.kind === 'chrono') {
    const events = await chronoEvents(cat.chrono!, level);
    return { type: 'chrono', category: cat.id, level, events, perCard: CHRONO_TIME[level] };
  }
  if (cat.kind === 'path') {
    const { map, region, puzzles } = await pathRound(level);
    return { type: 'path', category: cat.id, level, map: map.id, region: region.name, puzzles, timeLimit: PATH_TIME[level] };
  }
  if (cat.id === 'tr-mix') return triviaMixRound([], level);
  return triviaRound(cat.id, [cat.trivia!], level);
}
