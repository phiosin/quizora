import { CATEGORIES, catById, shuffle } from './categories';
import { cascadeMixRound, generateRound, loadChrono, triviaMixRound } from './generate';
import type { Level, RoundResult, RoundSpec } from './types';

/** Trivia themes players can veto before an arcade game, or pick as the arcade's theme. */
export const TRIVIA_CATS = CATEGORIES.filter((c) => c.kind === 'trivia' && c.trivia && !c.hidden);

/** Rounds in an arcade game. */
export const ARCADE_ROUNDS = 4;

/** The fourth round: one geography game, picked at random (countries and capitals more often). */
const OTHERS = ['map', 'map', 'cap-world', 'cap-world', 'map-us', 'map-rivers'];

/** Timeline for a theme: its own event set when there are enough events, else the world one. */
async function chronoFor(theme: string | undefined): Promise<string> {
  if (!theme || theme === 'history') return 'chr-world';
  const id = `chr-${theme}`;
  if (!CATEGORIES.some((c) => c.id === id)) return 'chr-world';
  const events = await loadChrono();
  return events.filter((e) => e.set === catById(id).chrono).length >= 20 ? id : 'chr-world';
}

/**
 * One Chrono order, one Border Hop, a trivia round and one geography round, shuffled.
 * Mixed: the trivia is a mix without the vetoed themes. Themed (a trivia slug like "gaming"):
 * trivia, timeline and Border Hop missions all lean into the theme.
 */
/** Share of arcades whose quiz round is a Cascade. */
const CASCADE_SHARE = 0.35;

export async function buildArcade(level: Level, vetoed: string[], theme?: string): Promise<RoundSpec[]> {
  const other = OTHERS[Math.floor(Math.random() * OTHERS.length)];
  const themeCat = theme ? TRIVIA_CATS.find((c) => c.trivia === theme) : undefined;
  const rounds = await Promise.all([
    chronoFor(themeCat?.trivia).then((id) => generateRound(id, level)),
    generateRound('path', level, undefined, themeCat?.trivia),
    // The quiz round is sometimes a Cascade (name 1, 2, … 6)
    Math.random() < CASCADE_SHARE
      ? themeCat
        ? generateRound(`cas-${themeCat.trivia}`, level)
        : cascadeMixRound(vetoed, level)
      : themeCat
        ? generateRound(themeCat.id, level)
        : triviaMixRound(vetoed, level),
    generateRound(other, level),
  ]);
  return shuffle(rounds);
}

// ---- solo runs, kept on this device ----
export interface SoloRun {
  level: Level;
  vetoed: string | null;
  /** Theme (trivia slug); none = mixed. */
  theme?: string;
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
