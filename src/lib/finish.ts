import { SCORES_SINCE } from './reset';
import { backend } from './backend';
import { t } from './i18n';
import type { GameRow, Level, RoundResult } from './types';
import { doneCount, total } from '../screens/matchStatus';
import { getProfile } from './profile';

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

export interface BoardEntry {
  score: number;
  name: string;
  /** ms timestamp, when known */
  when?: number;
  solo?: boolean;
  mine?: boolean;
  /** The game that just ended. */
  current?: boolean;
}

/** Every finished arcade score at this level from online duels (all players). */
function duelEntries(games: GameRow[], level: Level, me: string): BoardEntry[] {
  const out: BoardEntry[] = [];
  for (const g of games) {
    if (g.settings.mode !== 'arcade' || g.settings.difficulty.kind !== 'fixed' || g.settings.difficulty.level !== level) continue;
    const n = g.rounds?.length ?? 0;
    if (!n) continue;
    const when = g.created_at ? Date.parse(g.created_at) : undefined;
    // Scores from before the last fresh start no longer count
    if (!when || when < SCORES_SINCE) continue;
    const sides: [GameRow['host_results'], string, string | null][] = [
      [g.host_results, g.host_name, g.host_id],
      [g.guest_results, g.guest_name ?? '?', g.guest_id],
    ];
    for (const [r, name, id] of sides) if (doneCount(r) >= n) out.push({ score: total(r), name, when, mine: id === me });
  }
  return out;
}

/**
 * The arcade high score list of a level: everyone's duel scores plus your own solo games, best first,
 * with the game that just ended marked (`counted` = it is already among the stored scores).
 */
export async function arcadeBoard(level: Level, score: number, counted: boolean, solo: boolean): Promise<{ list: BoardEntry[]; rank: number }> {
  const me = getProfile();
  const games = await backend.allGames().catch(() => [] as GameRow[]);
  const list: BoardEntry[] = [
    ...duelEntries(games, level, me.id),
    ...(soloHistory()[level] ?? []).map((score) => ({ score, name: me.name, solo: true, mine: true })),
  ];
  // Mark this game: take its stored copy out (if any), then put it back marked
  if (counted) {
    const k = list.findIndex((e) => e.mine && e.score === score && !!e.solo === solo);
    if (k >= 0) list.splice(k, 1);
  }
  list.push({ score, name: me.name, solo, mine: true, current: true, when: Date.now() });
  // Ties: the older score stays ahead
  list.sort((a, b) => b.score - a.score || (a.current ? 1 : b.current ? -1 : (a.when ?? 0) - (b.when ?? 0)));
  return { list, rank: list.findIndex((e) => e.current) + 1 };
}

// ---------- Sharing ----------
export const APP_URL = 'https://phiosin.github.io/quizora/';
export function inviteText(score?: number, levelName?: string) {
  const brag = score !== undefined && levelName ? t('I just scored {n} points in the Arcade ({level}). Can you beat that?', { n: score, level: levelName }) + ' ' : '';
  return brag + t('I found this great trivia game: Quizora! Maps, timelines, music and duels with friends. Free, no ads. Play it yourself:');
}
