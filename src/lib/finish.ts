import { backend } from './backend';
import { t } from './i18n';
import type { GameRow, Level, RoundResult } from './types';
import { doneCount, total } from '../screens/matchStatus';

/** How well a round went: 0 = could do better … 3 = perfect. */
export function tierOf(r: RoundResult | null | undefined): 0 | 1 | 2 | 3 {
  if (!r || r.status !== 'done' || r.gaveUp || !r.total) return 0;
  const q = r.correct / r.total;
  return q >= 0.95 ? 3 : q >= 0.7 ? 2 : q >= 0.4 ? 1 : 0;
}

const RATINGS: string[][] = [
  [t('🌱 Could do better'), t('🌱 A tough one'), t('🌱 Next time!')],
  [t('👍 Not bad'), t('👍 Solid effort'), t('👍 Getting there')],
  [t('🔥 Great round'), t('🔥 Strong stuff'), t('🔥 Very nice!')],
  [t('🌟 Perfect!'), t('🌟 Flawless!'), t('🌟 Nailed it!')],
];
/** A short verdict for a round (the wording varies, but stays the same for the same round). */
export const ratingOf = (r: RoundResult | null | undefined, i: number) => {
  const tier = tierOf(r);
  const list = RATINGS[tier];
  return { tier, text: list[(i + (r?.score ?? 0)) % list.length] };
};

/** Headline for the whole game, from the average round tier. */
export function headlineOf(results: (RoundResult | null | undefined)[]): string {
  const avg = results.reduce((s, r) => s + tierOf(r), 0) / Math.max(1, results.length);
  return avg >= 2.6 ? t('Brilliant game!') : avg >= 1.8 ? t('Great game!') : avg >= 1 ? t('Good game!') : t('Keep at it!');
}

// ---------- Arcade high scores ----------
const HISTORY_KEY = 'quizora:arcade-history';

/** Your own finished solo arcade totals per level (newest last). */
function soloHistory(): Partial<Record<Level, number[]>> {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '{}');
  } catch {
    return {};
  }
}
export function addSoloScore(level: Level, score: number) {
  const h = soloHistory();
  h[level] = [...(h[level] ?? []), score].slice(-100);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(h));
  } catch {
    /* ignore */
  }
}

/** Every finished arcade score at this level from online duels (all players). */
function duelScores(games: GameRow[], level: Level): number[] {
  const out: number[] = [];
  for (const g of games) {
    if (g.settings.mode !== 'arcade' || g.settings.difficulty.kind !== 'fixed' || g.settings.difficulty.level !== level) continue;
    const n = g.rounds?.length ?? 0;
    if (!n) continue;
    for (const r of [g.host_results, g.guest_results]) if (doneCount(r) >= n) out.push(total(r));
  }
  return out;
}

/**
 * Where a score lands on the arcade high score list of its level: everyone's duel scores
 * plus your own solo games. `counted` = the score is already in the list (so it isn't added twice).
 */
export async function arcadeRank(level: Level, score: number, counted: boolean): Promise<{ rank: number; of: number } | null> {
  const games = await backend.allGames().catch(() => null);
  if (!games) return null;
  const list = [...duelScores(games, level), ...(soloHistory()[level] ?? [])];
  const rank = 1 + list.filter((s) => s > score).length;
  return { rank, of: Math.max(rank, counted ? list.length : list.length + 1) };
}

// ---------- Sharing ----------
export const APP_URL = 'https://phiosin.github.io/quizora/';
export function inviteText(score?: number, levelName?: string) {
  const brag = score !== undefined && levelName ? t('I just scored {n} points in the Arcade ({level}). Can you beat that?', { n: score, level: levelName }) + ' ' : '';
  return brag + t('I found this great trivia game: Quizora! Maps, timelines, music and duels with friends. Free, no ads. Play it yourself:');
}
