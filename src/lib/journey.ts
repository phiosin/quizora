import type { PowerUp } from './powerups';
import { chronoFor, TRIVIA_CATS } from './arcade';
import { CATEGORIES, LEVEL_NAMES, shuffle, type Category } from './categories';
import { blitzRound, cascadeMixRound, firstRound, generateRound, imageMixRound, oddMixRound, suddenRound, triviaMixRound, yearRound } from './generate';
import { t } from './i18n';
import type { Level, RoundResult, RoundSpec } from './types';
import { cascadeMax } from '../rounds/CascadeRound';
import { PATH_MAX } from '../rounds/PathRound';

/**
 * The Journey: start at Bronze with four games; every boss you beat opens the next level
 * and two new games. A level's boss mixes the two games that came with it.
 */
export type GameKey =
  | 'timeline'
  | 'hop'
  | 'map'
  | 'quiz'
  | 'year'
  | 'first'
  | 'image'
  | 'music'
  | 'odd'
  | 'cascade'
  | 'sudden'
  | 'capitals'
  | 'blitz'
  | 'specials'
  | 'truefalse'
  | 'quote'
  | 'hilo'
  | 'flags'
  | 'logos'
  | 'zoom'
  | 'whoami'
  | 'closecall'
  | 'rank'
  | 'pairs';

export interface GameInfo {
  emoji: string;
  name: string;
  how: string;
  /** Category to start in Practice ("Try it"). */
  practice: string;
}

export const GAMES: Record<GameKey, GameInfo> = {
  timeline: { emoji: '⏳', name: t('Timeline'), how: t('Drag events into the right order.'), practice: 'chr-world' },
  hop: { emoji: '🧭', name: t('Border Hop'), how: t('Connect two countries over land.'), practice: 'path' },
  map: { emoji: '🗺️', name: t('Map quiz'), how: t('Name or find countries on the map.'), practice: 'map' },
  quiz: { emoji: '❓', name: t('Old School'), how: t('Classic quiz questions from every theme, like in the good old days.'), practice: 'tr-mix' },
  year: { emoji: '📅', name: t('Year guess'), how: t('Slide to the year an event happened.'), practice: 'year' },
  first: { emoji: '⏮️', name: t('Which came first?'), how: t('Two events: tap the earlier one.'), practice: 'first' },
  image: { emoji: '🖼️', name: t('Image quiz'), how: t('Four pictures: tap the right one.'), practice: 'img-mix' },
  music: { emoji: '🎧', name: t('Music quiz'), how: t('Hear a few seconds, name the song or soundtrack.'), practice: 'mu-mix' },
  odd: { emoji: '🧩', name: t('Odd One Out'), how: t('Four things: which one doesn’t belong?'), practice: 'odd-mix' },
  cascade: { emoji: '🪜', name: t('Cascade'), how: t('Name 1, then 2, … up to 6 answers.'), practice: 'cas-mix' },
  sudden: { emoji: '💀', name: t('Sudden Death'), how: t('One wrong answer and it’s over.'), practice: 'sudden' },
  capitals: { emoji: '🏛️', name: t('Capitals'), how: t('Capitals of the world.'), practice: 'cap-world' },
  blitz: { emoji: '⚡', name: t('Blitz'), how: t('45 seconds, as many right answers as you can.'), practice: 'blitz' },
  specials: { emoji: '🌊', name: t('Rivers & US states'), how: t('The specialist maps: European rivers and US states.'), practice: 'map-rivers' },
  truefalse: { emoji: '✅', name: t('True or False'), how: t('Quick statements: true or false?'), practice: 'bk-tf' },
  quote: { emoji: '💬', name: t('Finish the Quote'), how: t('Famous lines: pick how they end.'), practice: 'bk-quote' },
  hilo: { emoji: '↕️', name: t('Higher or Lower'), how: t('Two things: which has more?'), practice: 'bk-hilo' },
  flags: { emoji: '🏳️', name: t('Flags'), how: t('Whose flag is it?'), practice: 'bk-flags' },
  logos: { emoji: '🏷️', name: t('Logos'), how: t('Whose logo is it?'), practice: 'bk-logos' },
  zoom: { emoji: '🔍', name: t('Zoom'), how: t('A picture, very close up, zooming out: what is it?'), practice: 'bk-zoom' },
  whoami: { emoji: '🕵️', name: t('Who am I?'), how: t('Clues get easier: answer early for more points.'), practice: 'bk-whoami' },
  closecall: { emoji: '🎯', name: t('Close Call'), how: t('How tall, how many, how much? Guess the number.'), practice: 'bk-close' },
  rank: { emoji: '🥇', name: t('Rank it'), how: t('Five things: from the most to the least.'), practice: 'bk-rank' },
  pairs: { emoji: '🔗', name: t('Pairs'), how: t('Match four pairs.'), practice: 'bk-pairs' },
};

export interface Boss {
  emoji: string;
  name: string;
  taunt: string;
  /** Said after a round when you're ahead / behind. */
  ahead: string[];
  behind: string[];
  /** Share of a round's nominal maximum the boss scores (random within). */
  range: [number, number];
  rounds: number;
}

export interface Chapter {
  level: Level;
  games: GameKey[];
  /** The two games its boss mixes (the Grandmaster takes anything unlocked). */
  bossGames: GameKey[];
  boss: Boss;
}

export const CHAPTERS: Chapter[] = [
  {
    level: 1,
    games: ['timeline', 'hop', 'map', 'quiz'],
    bossGames: ['truefalse'],
    boss: {
      emoji: '🦉',
      name: t('Grimhoot'),
      taunt: t('Dates and borders are my homework. Are they yours?'),
      ahead: [t('Hoo! Beginner’s luck, surely.'), t('Hmm. I may need my reading glasses.'), t('Do not get comfortable, young owl.')],
      behind: [t('Hoo-hoo! Study harder!'), t('A professor is never wrong. Well, rarely.'), t('Shall I lend you my atlas?')],
      range: [0.45, 0.65],
      rounds: 2,
    },
  },
  {
    level: 2,
    games: ['year', 'first'],
    bossGames: ['hilo'],
    boss: {
      emoji: '🦊',
      name: t('Madame Renard'),
      taunt: t('I never forget a date. Never.'),
      ahead: [t('Oh là là… you have done your homework.'), t('A lucky guess, chéri.'), t('Hmph. Next round is mine.')],
      behind: [t('Time is on my side, darling.'), t('Tick, tock. Too slow!'), t('History favours the clever fox.')],
      range: [0.47, 0.67],
      rounds: 2,
    },
  },
  {
    level: 3,
    games: ['image', 'music'],
    bossGames: ['zoom'],
    boss: {
      emoji: '🎩',
      name: t('The Maestro'),
      taunt: t('Eyes and ears, please. The show begins.'),
      ahead: [t('Bravo… but the finale is mine.'), t('An encore? We shall see.'), t('Hmm, you have an ear for this.')],
      behind: [t('Out of tune, my friend!'), t('Applause for… me.'), t('Watch and learn.')],
      range: [0.49, 0.69],
      rounds: 2,
    },
  },
  {
    level: 4,
    games: ['odd', 'cascade'],
    bossGames: ['cascade'],
    boss: {
      emoji: '🐙',
      name: t('Dr. Octavia'),
      taunt: t('Eight arms, eight answers. How many have you got?'),
      ahead: [t('Intriguing. Very intriguing.'), t('You think in patterns. So do I.'), t('My tentacles are tingling.')],
      behind: [t('Too many arms on my side, I’m afraid.'), t('Pattern spotted: you’re losing.'), t('Ink-credible, isn’t it?')],
      range: [0.51, 0.71],
      rounds: 2,
    },
  },
  {
    level: 5,
    games: ['sudden', 'capitals'],
    bossGames: ['whoami'],
    boss: {
      emoji: '🐻',
      name: t('Captain Atlas'),
      taunt: t('One slip and you’re overboard. Ready?'),
      ahead: [t('Steady, sailor… for now.'), t('Grr. A fair wind for you.'), t('The sea is long. We’ll see.')],
      behind: [t('Man overboard!'), t('Every capital, every coast: mine!'), t('Hold the line, if you can.')],
      range: [0.53, 0.73],
      rounds: 2,
    },
  },
  {
    level: 6,
    games: ['blitz', 'specials'],
    bossGames: ['blitz'],
    boss: {
      emoji: '🐉',
      name: t('The Grandmaster'),
      taunt: t('You have beaten my students. Now face everything.'),
      ahead: [t('Impressive. Few get this far.'), t('The fire grows. Continue.'), t('So the legends were true…')],
      behind: [t('Everything burns before the Grandmaster.'), t('Is that all you’ve learned?'), t('Kneel, challenger.')],
      range: [0.55, 0.75],
      rounds: 3,
    },
  },
];

export const chapterOf = (level: Level) => CHAPTERS[level - 1];
/** Stars needed on a level to summon its boss. */
export const STAR_GOAL = 8;

// ---------- progress (this device; ready to sync later) ----------
export interface JourneyState {
  /** Bosses beaten (levels). */
  beaten: Level[];
  /** Stars earned per level. */
  stars: Partial<Record<Level, number>>;
  /** Lost attempts per boss (each makes the boss a bit weaker). */
  losses: Partial<Record<Level, number>>;
  /** Journey games played per level (new games come up more in the first few). */
  played: Partial<Record<Level, number>>;
  /** Stars per game on each level, oldest first (for the way-to-the-boss summary). */
  log?: Partial<Record<Level, number[]>>;
  /** Games of the last arcade, so the next one varies. */
  last?: GameKey[];
  /** Hearts left in this run: losing to a boss costs one; at zero the run is over. */
  hearts: number;
  /** Which run this is (1, 2, …). */
  run: number;
  /** Highest level ever reached: its games stay unlocked across runs. */
  best: Level;
  /** How the previous run ended. */
  lastRun?: { run: number; reached: Level };
  /** The best run so far (the high score): most bosses beaten, then most stars. */
  bestRun?: RunRecord;
  /** Your climber on the lair trails (chosen once). */
  avatar?: string;
  /** Power-ups picked at the boss's door for the next fight. */
  powerups?: PowerUp[];
  /** Set once a level's trail has been shown (its walk-in plays only the first time). */
  camp?: Partial<Record<Level, number>>;
  /** Rounds played on each level's trail: every round is one stop, STEPS reach the boss's door. */
  steps?: Partial<Record<Level, number>>;
  /** The bonus round at the current door: won (80 % or more) earns one power-up. Cleared after a fight. */
  bonus?: 'won' | 'lost';
}
export interface RunRecord {
  run: number;
  /** Level reached (the boss you were working on). */
  reached: Level;
  bosses: number;
  stars: number;
}
/** How far this run has got. */
export const runRecord = (j: JourneyState): RunRecord => ({
  run: j.run,
  reached: currentLevel(j),
  bosses: j.beaten.length,
  stars: Object.values(j.stars).reduce((s: number, x) => s + (x ?? 0), 0),
});
const better = (a: RunRecord, b?: RunRecord) => !b || a.bosses > b.bosses || (a.bosses === b.bosses && a.stars > b.stars);
/** The high score: the best run so far, including the one you're on. */
export function bestRun(j: JourneyState): RunRecord {
  const now = runRecord(j);
  const old = j.bestRun ?? (j.lastRun ? { run: j.lastRun.run, reached: j.lastRun.reached, bosses: j.lastRun.reached - 1, stars: 0 } : undefined);
  return better(now, old) || !old ? now : old;
}
/** Hearts per run. */
export const HEARTS = 3;
const KEY = 'quizora:journey';

export function loadJourney(): JourneyState {
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (j && Array.isArray(j.beaten)) {
      const s = { stars: {}, losses: {}, played: {}, hearts: HEARTS, run: 1, ...j } as JourneyState;
      s.best = Math.max(s.best ?? 1, currentLevel(s)) as Level;
      return s;
    }
  } catch {
    /* ignore */
  }
  return { beaten: [], stars: {}, losses: {}, played: {}, hearts: HEARTS, run: 1, best: 1 };
}
export function saveJourney(j: JourneyState) {
  j.bestRun = bestRun(j);
  try {
    localStorage.setItem(KEY, JSON.stringify(j));
  } catch {
    /* ignore */
  }
}

/** The level you're working on (the highest one open). */
export const currentLevel = (j: JourneyState): Level => Math.min(6, 1 + j.beaten.length) as Level;
export const isOpen = (j: JourneyState, level: Level) => level <= currentLevel(j);
export const allBeaten = (j: JourneyState) => j.beaten.includes(6);
export const bossReady = (j: JourneyState) => !allBeaten(j) && stepsAt(j, currentLevel(j)) >= STEPS;

/** Level at which a game opens. */
export const unlockLevel = (g: GameKey): Level => CHAPTERS.find((c) => c.games.includes(g))!.level;
/** Games stay unlocked across runs: everything up to the best level you ever reached. */
/** Every game is open from the start (bosses bring their special game to the fight instead of unlocking it). */
export const unlockedGames = (_j?: JourneyState): GameKey[] => (Object.keys(GAMES) as GameKey[]).filter((g) => available(g));

/** The bosses' special games: they turn up outside boss fights too, just less often. */
export const SPECIAL_GAMES: GameKey[] = ['truefalse', 'hilo', 'zoom', 'cascade', 'whoami', 'blitz'];
/** Each boss's special game, the first round of its fight. */
export const BOSS_SPECIAL: Record<Level, GameKey> = { 1: 'truefalse', 2: 'hilo', 3: 'zoom', 4: 'cascade', 5: 'whoami', 6: 'blitz' };

/** Image quiz only once its category exists (the data is still being built). */
const imageCat = (): Category | undefined => CATEGORIES.find((c) => (c.kind as string) === 'image');
export const available = (g: GameKey) => g !== 'image' || !!imageCat();

/** Which game a practice category belongs to. */
export function gameOfCategory(c: Category): GameKey | null {
  switch (c.kind as string) {
    case 'map':
      return c.id === 'map-us' || c.id === 'map-rivers' ? 'specials' : 'map';
    case 'path':
      return 'hop';
    case 'chrono':
      return 'timeline';
    case 'capitals':
      return 'capitals';
    case 'trivia':
      return 'quiz';
    case 'cascade':
      return 'cascade';
    case 'odd':
      return 'odd';
    case 'music':
      return 'music';
    case 'year':
      return 'year';
    case 'first':
      return 'first';
    case 'sudden':
      return 'sudden';
    case 'blitz':
      return 'blitz';
    case 'image':
      return 'image';
    case 'number':
      return 'closecall';
    case 'rank':
      return 'rank';
    case 'pairs':
      return 'pairs';
    case 'bank':
      return ({ tf: 'truefalse', quote: 'quote', hilo: 'hilo', flags: 'flags', logos: 'logos', zoom: 'zoom', whoami: 'whoami' } as const)[c.bank!];
  }
  return null;
}

// ---------- stars ----------
/** 0–3 stars for a round. Higher levels are a little more forgiving, so they stay reachable. */
export function starsFor(r: RoundResult | null | undefined, level: Level): number {
  if (!r || r.status !== 'done' || r.gaveUp || !r.total) return 0;
  const q = r.correct / r.total + 0.04 * (level - 1);
  return q >= 0.95 ? 3 : q >= 0.7 ? 2 : q >= 0.4 ? 1 : 0;
}

/** A finished game (its rounds' stars were already added one by one). Returns the stars per round. */
export function addGameStars(level: Level, results: (RoundResult | null)[]): number[] {
  const j = loadJourney();
  const counts = level === currentLevel(j) && !allBeaten(j);
  const per = results.map((r) => (counts ? starsFor(r, level) : 0));
  if (counts) {
    j.played[level] = (j.played[level] ?? 0) + 1;
    j.log = { ...j.log, [level]: [...(j.log?.[level] ?? []), per.reduce((s, x) => s + x, 0)] };
    saveJourney(j);
  }
  return per;
}

// ---------- building games ----------
interface Opts {
  level: Level;
  vetoed: string[];
  theme?: string;
  sound: boolean;
}

/** What a game key actually plays here (no sound → no music, no image data yet → Odd One Out). */
function resolve(g: GameKey, sound: boolean): GameKey[] {
  if (g === 'music' && !sound) return ['odd', 'quiz'];
  if (g === 'image' && !available('image')) return ['odd', 'quiz'];
  return [g];
}

async function buildGame(g: GameKey, o: Opts): Promise<RoundSpec> {
  const { level, vetoed, theme } = o;
  const themeCat = theme ? TRIVIA_CATS.find((c) => c.trivia === theme) : undefined;
  switch (g) {
    case 'timeline':
      return generateRound(await chronoFor(themeCat?.trivia), level);
    case 'hop':
      return generateRound('path', level, undefined, themeCat?.trivia);
    case 'map':
      return generateRound('map', level);
    case 'quiz':
      return themeCat ? generateRound(themeCat.id, level) : triviaMixRound(vetoed, level);
    case 'year':
      return yearRound(level);
    case 'first':
      return firstRound(level);
    case 'image':
      return themeCat ? generateRound(`img-${themeCat.trivia}`, level) : imageMixRound(vetoed, level);
    case 'music':
      return generateRound('mu-mix', level);
    case 'odd':
      return themeCat ? generateRound(`odd-${themeCat.trivia}`, level) : oddMixRound(vetoed, level);
    case 'cascade':
      return themeCat ? generateRound(`cas-${themeCat.trivia}`, level) : cascadeMixRound(vetoed, level);
    case 'sudden':
      return suddenRound(level);
    case 'capitals':
      return generateRound('cap-world', level);
    case 'blitz':
      return blitzRound(level);
    case 'specials':
      return generateRound(Math.random() < 0.5 ? 'map-rivers' : 'map-us', level);
    case 'truefalse':
      return generateRound('bk-tf', level);
    case 'quote':
      return generateRound('bk-quote', level);
    case 'hilo':
      return generateRound('bk-hilo', level);
    case 'flags':
      return generateRound('bk-flags', level);
    case 'logos':
      return generateRound('bk-logos', level);
    case 'zoom':
      return generateRound('bk-zoom', level);
    case 'whoami':
      return generateRound('bk-whoami', level);
    case 'closecall':
      return generateRound('bk-close', level);
    case 'rank':
      return generateRound('bk-rank', level);
    case 'pairs':
      return generateRound('bk-pairs', level);
  }
}

/** Picks distinct playable games (fallbacks resolved), in the given order of preference. */
function distinct(keys: GameKey[], sound: boolean, n: number): GameKey[] {
  const out: GameKey[] = [];
  for (const k of keys) {
    if (out.length >= n) break;
    const g = resolve(k, sound).find((x) => !out.includes(x));
    if (g) out.push(g);
  }
  return out;
}

/** The map games: only one of them per game, so a game never turns into a geography session. */
const GEO_GAMES: GameKey[] = ['hop', 'map', 'capitals', 'specials', 'flags'];
/** The history games share one pool of events: one of them per game too, or it feels like the same game twice. */
const HISTORY_GAMES: GameKey[] = ['timeline', 'year', 'first'];
/** Higher or Lower, Close Call and Rank it share the numbers bank. */
const NUMBER_GAMES: GameKey[] = ['hilo', 'closecall', 'rank'];
const FAMILIES = [GEO_GAMES, HISTORY_GAMES, NUMBER_GAMES];
const clashes = (x: GameKey, out: GameKey[]) => FAMILIES.some((f) => f.includes(x) && out.some((o) => f.includes(o)));
/** Like distinct, but with at most one map game and one history game. */
function mixed(keys: GameKey[], sound: boolean, n: number): GameKey[] {
  const out: GameKey[] = [];
  for (const k of keys) {
    if (out.length >= n) break;
    const g = resolve(k, sound).find((x) => !out.includes(x) && !clashes(x, out));
    if (g) out.push(g);
  }
  return out.length >= n ? out : distinct(keys, sound, n);
}

/** Weighted shuffle: items with a bigger weight tend to come first. */
function weightedOrder<T>(items: T[], weight: (x: T) => number): T[] {
  return items
    .map((x) => ({ x, k: Math.pow(Math.random(), 1 / Math.max(0.01, weight(x))) }))
    .sort((a, b) => b.k - a.k)
    .map((e) => e.x);
}

/**
 * A solo arcade from the games you've unlocked: 4 different games. Games that just opened come up
 * more in your first games at a level, and the last game's games a bit less, so it varies.
 */
export async function buildJourneyArcade(level: Level, vetoed: string[], theme: string | undefined, sound: boolean): Promise<RoundSpec[]> {
  const j = loadJourney();
  const pool = unlockedGames(j);
  // The whole pool, at random: special (boss) games less often, last game's games less often
  const order = weightedOrder(pool, (g) => {
    let w = 1;
    if (SPECIAL_GAMES.includes(g)) w *= 0.35;
    if (j.last?.includes(g)) w *= 0.3;
    return w;
  });
  // A good mix: one map game and one history game at most
  const keys = mixed(order, sound, 4);
  j.last = keys;
  saveJourney(j);
  const rounds = await Promise.all(keys.map((g) => buildGame(g, { level, vetoed, theme, sound })));
  return shuffle(rounds);
}

/**
 * The most points a round can give, for "x% of the best possible score".
 * Time bonuses on the maps are left out (a perfect map counts as 100%).
 */
export function maxScore(spec: RoundSpec): number {
  switch (spec.type) {
    case 'choice': {
      if (spec.mode === 'blitz') return 100 * (spec.target ?? 10);
      if (spec.mode === 'sudden') {
        const n = spec.target ?? spec.questions.length;
        return 100 * n + 5 * n * (n - 1);
      }
      return 100 * spec.questions.length;
    }
    case 'first':
      return 100 * spec.pairs.length;
    case 'music':
      return 100 * spec.questions.length;
    case 'chrono':
      return 100 * (spec.events.length - 1);
    case 'year':
      return 100 * spec.events.length;
    case 'map-type':
    case 'map-locate':
      return 100 * spec.items.length;
    case 'path':
      return PATH_MAX * spec.puzzles.length;
    case 'cascade':
      return cascadeMax(spec);
    case 'number':
      return 100 * spec.items.length;
    case 'rank':
    case 'pairs':
      return 100 * spec.sets.length;
  }
}

/** Share of the best possible score, 0–100. */
export const pctOfMax = (score: number, rounds: RoundSpec[]) => {
  const max = rounds.reduce((s, r) => s + maxScore(r), 0);
  return max > 0 ? Math.min(100, Math.round((100 * score) / max)) : 0;
};

// ---------- bosses ----------
/** Rough most points a round can give, to scale the boss's score. */
export function nominalMax(spec: RoundSpec): number {
  switch (spec.type) {
    case 'choice':
      return spec.mode ? 100 * (spec.target ?? 10) : 80 * spec.questions.length;
    case 'first':
      return 80 * spec.pairs.length;
    case 'music':
      return 80 * spec.questions.length;
    case 'chrono':
      return 100 * (spec.events.length - 1);
    case 'year':
      return 100 * spec.events.length;
    case 'map-type':
    case 'map-locate':
      return 100 * spec.items.length;
    case 'path':
      return PATH_MAX * spec.puzzles.length;
    case 'cascade':
      return cascadeMax(spec);
    case 'number':
      return 100 * spec.items.length;
    case 'rank':
    case 'pairs':
      return 100 * spec.sets.length;
  }
}

/** The boss's rounds: one of each of its level's games (the Grandmaster: anything you've unlocked). */
export async function buildBossRounds(level: Level, sound: boolean): Promise<RoundSpec[]> {
  const ch = chapterOf(level);
  const j = loadJourney();
  // the boss's special game first, then a good mix of the rest
  const rest = shuffle(unlockedGames(j).filter((g) => !SPECIAL_GAMES.includes(g)));
  const keys = mixed([BOSS_SPECIAL[level], ...rest], sound, ch.boss.rounds);
  return Promise.all(keys.map((g) => buildGame(g, { level, vetoed: [], sound })));
}

/** The boss's score for a round: random within its range, a little weaker after each lost attempt. */
export function bossScore(spec: RoundSpec, level: Level, losses: number): number {
  const [lo, hi] = chapterOf(level).boss.range;
  const r = lo + Math.random() * (hi - lo) - 0.04 * Math.min(3, losses);
  return Math.max(0, Math.round(r * nominalMax(spec)));
}

/** Records a boss fight. A loss costs a heart; the last heart ends the run (back to Bronze, unlocked games stay). */
export function recordBoss(level: Level, won: boolean): { runOver: boolean; hearts: number } {
  const j = loadJourney();
  let runOver = false;
  // power-ups are for one boss only: whatever wasn't used is gone after the fight, and so is the bonus round
  j.powerups = [];
  j.bonus = undefined;
  if (won) {
    if (!j.beaten.includes(level)) j.beaten.push(level);
    j.best = Math.max(j.best, Math.min(6, level + 1)) as Level;
  } else {
    j.losses[level] = (j.losses[level] ?? 0) + 1;
    j.hearts -= 1;
    if (j.hearts <= 0) {
      runOver = true;
      j.bestRun = bestRun(j);
      Object.assign(j, { lastRun: { run: j.run, reached: level }, beaten: [], stars: {}, losses: {}, played: {}, log: {}, last: undefined, hearts: HEARTS, run: j.run + 1, powerups: [], camp: {}, steps: {}, bonus: undefined });
    }
  }
  saveJourney(j);
  return { runOver, hearts: runOver ? 0 : j.hearts };
}

export const levelName = (l: Level) => LEVEL_NAMES[l];

// ---------- the lair trail ----------
/** Every round played is one stop on the trail; after STEPS rounds you're at the boss's door. */
export const STEPS = 4;
/** Where you are on a level's trail (older saves counted stars: every 2 was a camp). */
export const stepsAt = (j: JourneyState, level: Level) => j.steps?.[level] ?? Math.min(STEPS, Math.floor((j.stars[level] ?? 0) / 2));
/** A bonus round needs this share of the best possible score to earn a power-up. */
export const BONUS_PCT = 80;

/** A finished round: its stars count, and on the trail you move one stop (not in the bonus round). */
export function addRoundResult(level: Level, r: RoundResult, bonus = false): { stars: number; steps: number } {
  const j = loadJourney();
  if (level !== currentLevel(j) || allBeaten(j)) return { stars: 0, steps: stepsAt(j, level) };
  const stars = starsFor(r, level);
  j.stars[level] = (j.stars[level] ?? 0) + stars;
  const steps = bonus ? stepsAt(j, level) : Math.min(STEPS, stepsAt(j, level) + 1);
  j.steps = { ...j.steps, [level]: steps };
  saveJourney(j);
  return { stars, steps };
}

/** The bonus round's verdict at the door. */
export function recordBonus(won: boolean) {
  const j = loadJourney();
  j.bonus = won ? 'won' : 'lost';
  saveJourney(j);
}

/** The power-up picked at the door goes into the fight (and is gone afterwards). */
export function takePowerUps(): PowerUp[] {
  const j = loadJourney();
  const taken = j.bonus === 'won' ? (j.powerups ?? []).slice(0, 1) : [];
  j.powerups = [];
  saveJourney(j);
  return taken;
}
