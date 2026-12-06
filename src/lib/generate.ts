import { catById, shuffle } from './categories';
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

// Chrono order: cards to place per level (plus one starting card), seconds per card
const CHRONO_COUNT = [0, 8, 10, 12, 15];
const CHRONO_TIME = [0, 30, 30, 25, 20];

/** Easy: famous events far apart. Hard: lesser-known ones, bunched closer together in time. */
async function chronoEvents(set: string, level: Level): Promise<string[]> {
  const all = (await loadChrono()).filter((e) => e.set === set);
  const need = CHRONO_COUNT[level] + 1;
  let pool = all.filter((e) => e.tier <= (level === 1 ? 1 : level === 2 ? 2 : 3));
  if (pool.length < need * 1.4) pool = all.filter((e) => e.tier <= Math.min(3, level + 1));
  if (level >= 3) {
    // Bunch around a random moment in time
    const centre = shuffle(pool)[0].year;
    const keep = level === 3 ? Math.max(need * 2, 30) : need + 6;
    pool = [...pool].sort((a, b) => Math.abs(a.year - centre) - Math.abs(b.year - centre)).slice(0, keep);
  }
  const gap = level === 1 ? 8 : level === 2 ? 3 : 0;
  const picked: ChronoEvent[] = [];
  for (const e of shuffle(pool)) {
    if (picked.length >= need) break;
    if (picked.some((p) => Math.abs(p.year - e.year) < gap || p.title === e.title)) continue;
    picked.push(e);
  }
  for (const e of shuffle(pool)) if (picked.length < need && !picked.includes(e)) picked.push(e);
  return picked.map((e) => e.id);
}

// Border Hop: puzzles per round, countries in between per level, spare guesses, time
const PATH_PUZZLES = 3;
const PATH_LEN: [number, number][] = [[0, 0], [1, 2], [2, 3], [3, 4], [4, 6]];
const PATH_SPARE = [0, 4, 3, 3, 2];
const PATH_TIME = [0, 150, 180, 210, 240];

async function pathPuzzles(map: MapData, level: Level): Promise<PathPuzzle[]> {
  const graph = await loadGraph(map);
  const tier = new Map(map.items.map((i) => [i.id, i.tier]));
  const [lo, hi] = PATH_LEN[level];
  // Easier levels start and end at well-known countries
  const ends = map.items.filter((i) => (graph.get(i.id)?.length ?? 0) > 0 && (tier.get(i.id) ?? 4) <= Math.max(2, level));
  const out: PathPuzzle[] = [];
  const used = new Set<string>();
  for (let tries = 0; out.length < PATH_PUZZLES && tries < 400; tries++) {
    const a = ends[Math.floor(Math.random() * ends.length)].id;
    if (used.has(a)) continue;
    const d = distances(graph, a);
    const ok = ends.filter((b) => !used.has(b.id) && (d.get(b.id) ?? 0) - 1 >= lo && (d.get(b.id) ?? 0) - 1 <= hi);
    if (!ok.length) continue;
    const b = ok[Math.floor(Math.random() * ok.length)].id;
    used.add(a).add(b);
    out.push({ from: a, to: b, guesses: d.get(b)! - 1 + PATH_SPARE[level] });
  }
  if (!out.length) throw new Error('Could not build a route on this map.');
  return out;
}

interface Capital {
  id: string;
  country: string;
  capital: string;
  region: string;
  area: number;
}
const loadCapitals = () => fetchJson<Capital[]>('data/capitals.json');

// Round sizes per difficulty level (index 1..4)
const MAP_COUNT = [0, 5, 8, 12, 15];
const LOCATE_COUNT = [0, 5, 8, 10, 12];
const MAP_TIME = [0, 90, 120, 150, 180];
const CHOICE_TIME = [0, 20, 15, 12, 10];
const CHOICE_COUNT = 10;

/** Items of the right difficulty: level L draws mostly from tiers L-1..L. */
function poolFor<T extends { tier: Level }>(items: T[], level: Level, need: number): T[] {
  let pool = items.filter((x) => x.tier >= Math.max(1, level - 1) && x.tier <= level);
  if (pool.length < need) pool = items.filter((x) => x.tier <= level);
  if (pool.length < need) pool = items;
  return pool;
}

export async function generateRound(categoryId: string, level: Level, forceType?: MapSpec['type']): Promise<RoundSpec> {
  const cat = catById(categoryId);

  if (cat.kind === 'map') {
    const map = await loadMap(cat.map!);
    const type = forceType ?? (Math.random() < 0.5 ? 'map-type' : 'map-locate');
    const count = (type === 'map-type' ? MAP_COUNT : LOCATE_COUNT)[level];
    const items = shuffle(poolFor<MapItem>(map.items, level, count)).slice(0, count);
    return { type, category: cat.id, level, map: map.id, items: items.map((i) => i.id), timeLimit: MAP_TIME[level] };
  }

  if (cat.kind === 'chrono') {
    const events = await chronoEvents(cat.chrono!, level);
    return { type: 'chrono', category: cat.id, level, events, perCard: CHRONO_TIME[level] };
  }

  if (cat.kind === 'path') {
    const map = await loadMap(cat.map!);
    return { type: 'path', category: cat.id, level, map: map.id, puzzles: await pathPuzzles(map, level), timeLimit: PATH_TIME[level] };
  }

  if (cat.kind === 'capitals') {
    const all = await loadCapitals();
    const region = cat.region ? all.filter((c) => c.region === cat.region) : all;
    // Bigger countries tend to be better known → tier by area.
    const sorted = [...region].sort((a, b) => b.area - a.area);
    const tiered = sorted.map((c, i) => ({ ...c, tier: (1 + Math.floor((i * 4) / sorted.length)) as Level }));
    const picks = shuffle(poolFor(tiered, level, CHOICE_COUNT)).slice(0, CHOICE_COUNT);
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
    return { type: 'choice', category: cat.id, level, questions, perQuestion: CHOICE_TIME[level] };
  }

  // Trivia from The Trivia API (free, no key)
  const diff = level === 1 ? 'easy' : level === 2 ? 'medium' : 'hard';
  const res = await fetch(
    `https://the-trivia-api.com/v2/questions?limit=${CHOICE_COUNT}&categories=${cat.trivia}&difficulties=${diff}`,
  );
  if (!res.ok) throw new Error('Could not load trivia questions. Please try again.');
  const data: { question: { text: string }; correctAnswer: string; incorrectAnswers: string[] }[] = await res.json();
  if (!data.length) throw new Error('No trivia questions available right now.');
  const questions = data.map((q) => {
    const options = shuffle([q.correctAnswer, ...q.incorrectAnswers.slice(0, 3)]);
    return { text: q.question.text, options, answer: options.indexOf(q.correctAnswer) };
  });
  return { type: 'choice', category: cat.id, level, questions, perQuestion: CHOICE_TIME[level] + (level === 4 ? 0 : 5) };
}
