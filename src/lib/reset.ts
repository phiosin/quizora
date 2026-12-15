/**
 * Fresh starts after big updates: everyone's local progress and scores are wiped once,
 * and online duel scores from before the reset no longer count on the high score lists.
 * Bump DATA_VERSION (and move SCORES_SINCE) for the next reset.
 */
const DATA_VERSION = '2';
const VERSION_KEY = 'quizora:data-version';
/** Duel scores from games started before this no longer count. */
export const SCORES_SINCE = Date.parse('2026-12-15T17:45:00Z');

/** Progress and scores; name, language, sound and seen-question memory stay. */
const WIPE = ['quizora:arcade-run', 'quizora:arcade-best', 'quizora:arcade-history', 'quizora:journey', 'quizora:boss-fight'];

export function resetIfNeeded() {
  try {
    if (localStorage.getItem(VERSION_KEY) === DATA_VERSION) return;
    for (const k of WIPE) localStorage.removeItem(k);
    localStorage.setItem(VERSION_KEY, DATA_VERSION);
  } catch {
    /* ignore */
  }
}
