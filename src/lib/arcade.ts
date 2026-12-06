import { CATEGORIES, shuffle } from './categories';
import { generateRound, triviaMixRound } from './generate';
import type { Level, RoundResult, RoundSpec } from './types';

/** Trivia categories players can veto before an arcade game. */
export const TRIVIA_CATS = CATEGORIES.filter((c) => c.kind === 'trivia' && c.trivia);

/** Rounds in an arcade game. */
export const ARCADE_ROUNDS = 4;

/** The fourth round: one geography game, picked at random (countries and capitals more often). */
const OTHERS = ['map', 'map', 'cap-world', 'cap-world', 'map-us', 'map-rivers'];

/** One Chrono order, one Border Hop, a trivia mix without the vetoed categories, and one geography round, shuffled. */
export async function buildArcade(level: Level, vetoed: string[]): Promise<RoundSpec[]> {
  const other = OTHERS[Math.floor(Math.random() * OTHERS.length)];
  const rounds = await Promise.all([
    generateRound('chr-world', level),
    generateRound('path', level),
    triviaMixRound(vetoed, level),
    generateRound(other, level),
  ]);
  return shuffle(rounds);
}

// ---- solo runs, kept on this device ----
export interface SoloRun {
  level: Level;
  vetoed: string | null;
  rounds: RoundSpec[];
  results: (RoundResult | null)[];
  startedAt: number;
  /** Score already saved to the personal bests. */
  recorded?: boolean;
}

const RUN_KEY = 'quizora:arcade-run';
const BEST_KEY = 'quizora:arcade-best';

export function loadRun(): SoloRun | null {
  try {
    const r = JSON.parse(localStorage.getItem(RUN_KEY) || 'null');
    return r && Array.isArray(r.rounds) ? r : null;
  } catch {
    return null;
  }
}
export function saveRun(run: SoloRun | null) {
  try {
    if (run) localStorage.setItem(RUN_KEY, JSON.stringify(run));
    else localStorage.removeItem(RUN_KEY);
  } catch {
    /* ignore */
  }
}

export function bestScores(): Partial<Record<Level, number>> {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY) || '{}');
  } catch {
    return {};
  }
}
/** Saves a finished run; returns true if it is a new best for that level. */
export function recordScore(level: Level, score: number): boolean {
  const best = bestScores();
  const isBest = score > (best[level] ?? -1);
  if (isBest) {
    best[level] = score;
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(best));
    } catch {
      /* ignore */
    }
  }
  return isBest;
}
