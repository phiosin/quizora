import { CATEGORIES, catById, shuffle } from './categories';
import { cascadeMixRound, firstRound, imageMixRound, oddMixRound, generateRound, loadChrono, triviaMixRound, yearRound } from './generate';
import type { Level, RoundResult, RoundSpec } from './types';

/** Trivia themes players can veto before an arcade game, or pick as the arcade's theme. */
export const TRIVIA_CATS = CATEGORIES.filter((c) => c.kind === 'trivia' && c.trivia && !c.hidden);

/** Rounds in an arcade game. */
export const ARCADE_ROUNDS = 4;

/** The one geography round: Border Hop a bit more often than the rest. */
const GEO = ['path', 'path', 'map', 'cap-world', 'map-us', 'map-rivers'];

/** Timeline for a theme: its own event set when there are enough events, else the world one. */
export async function chronoFor(theme: string | undefined): Promise<string> {
  if (!theme || theme === 'history') return 'chr-world';
  const id = `chr-${theme}`;
  if (!CATEGORIES.some((c) => c.id === id)) return 'chr-world';
  const events = await loadChrono();
  return events.filter((e) => e.set === catById(id).chrono).length >= 20 ? id : 'chr-world';
}

/**
 * One Chrono order, one geography round (often Border Hop), a quiz round and a picture or time round, shuffled.
 * Mixed: the trivia is a mix without the vetoed themes. Themed (a trivia slug like "gaming"):
 * trivia, timeline and Border Hop missions all lean into the theme.
 */
/** Share of arcades whose quiz round is a Cascade. */
const CASCADE_SHARE = 0.3;
/** Share of arcades whose quiz round is Odd One Out (the rest: classic trivia). */
const ODD_SHARE = 0.3;

/** Share of arcades (with sound on, mixed / pop / gaming) whose quiz round is a music round. */
const MUSIC_SHARE = 0.35;
const MUSIC_THEMES = ['pop', 'gaming'];

/** sound: the player said they can play sound right now (music rounds only then). */
export async function buildArcade(level: Level, vetoed: string[], theme?: string, sound = false): Promise<RoundSpec[]> {
  const geo = GEO[Math.floor(Math.random() * GEO.length)];
  const extra = Math.random();
  const themeCat = theme ? TRIVIA_CATS.find((c) => c.trivia === theme) : undefined;
  const quizKind = Math.random();
  const rounds = await Promise.all([
    chronoFor(themeCat?.trivia).then((id) => generateRound(id, level)),
    geo === 'path' ? generateRound('path', level, undefined, themeCat?.trivia) : generateRound(geo, level),
    // The quiz round is sometimes music (if sound is OK) or a Cascade (name 1, 2, … 6)
    sound && (!theme || MUSIC_THEMES.includes(theme)) && !vetoed.includes('tr-pop') && Math.random() < MUSIC_SHARE
      ? generateRound('mu-mix', level)
      : quizKind < CASCADE_SHARE
      ? themeCat
        ? generateRound(`cas-${themeCat.trivia}`, level)
        : cascadeMixRound(vetoed, level)
      : quizKind < CASCADE_SHARE + ODD_SHARE
      ? themeCat
        ? generateRound(`odd-${themeCat.trivia}`, level)
        : oddMixRound(vetoed, level)
      : themeCat
        ? generateRound(themeCat.id, level)
        : triviaMixRound(vetoed, level),
    // Not a second map: pictures or a time game
    extra < 0.5 ? imageMixRound(vetoed, level) : extra < 0.75 ? yearRound(level) : firstRound(level),
  ]);
  return shuffle(rounds);
}

// ---- solo runs, kept on this device ----
export interface SoloRun {
  level: Level;
  vetoed: string | null;
  /** Theme (trivia slug); none = mixed. */
  theme?: string;
  /** The player could play sound when the run started. */
  sound?: boolean;
  rounds: RoundSpec[];
  results: (RoundResult | null)[];
  startedAt: number;
  /** Score already saved to the personal bests. */
  recorded?: boolean;
  /** Journey stars earned per round (set when the game is recorded). */
  stars?: number[];
  /** A single bonus round at the boss's door (no stop, can earn a power-up). */
  bonus?: boolean;
}

const RUN_KEY = 'quizora:arcade-run';
const BEST_KEY = 'quizora:arcade-best';

/** Free Arcade games are kept apart from the Adventure's. */
export const FREE_RUN_KEY = 'quizora:free-run';

export function loadRun(k = RUN_KEY): SoloRun | null {
  try {
    const r = JSON.parse(localStorage.getItem(k) || 'null');
    return r && Array.isArray(r.rounds) ? r : null;
  } catch {
    return null;
  }
}
export function saveRun(run: SoloRun | null, k = RUN_KEY) {
  try {
    if (run) localStorage.setItem(k, JSON.stringify(run));
    else localStorage.removeItem(k);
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
