import type { GameRow, Level, RoundResult } from './types';
import { addRoundResult, currentLevel, loadJourney } from './journey';

/**
 * Co-op: two players answer the same questions as a team. Per question: one of you right → 100,
 * both right → 125, nobody → 0. Rounds that aren't multiple choice: the better of you, plus a quarter of the other.
 */
export const BOTH_BONUS = 25;

export const isCoop = (g: Pick<GameRow, 'settings'>) => !!g.settings.coop;

export function teamResult(a: RoundResult | undefined, b: RoundResult | undefined): RoundResult | null {
  const done = [a, b].filter((r): r is RoundResult => !!r && r.status === 'done');
  if (!done.length) return null;
  if (done.length === 1) return done[0];
  const [x, y] = done;
  if (x.per && y.per && x.per.length === y.per.length) {
    let score = 0;
    let correct = 0;
    x.per.forEach((ok, i) => {
      const ok2 = y.per![i];
      if (ok || ok2) {
        score += 100;
        correct++;
      }
      if (ok && ok2) score += BOTH_BONUS;
    });
    return { status: 'done', score, correct, total: x.per.length, errors: x.per.length - correct, timeUsed: Math.max(x.timeUsed, y.timeUsed) };
  }
  const [hi, lo] = x.score >= y.score ? [x, y] : [y, x];
  const best = hi.total && lo.total && lo.correct / lo.total > hi.correct / hi.total ? lo : hi;
  return { ...best, score: hi.score + Math.round(lo.score / 4) };
}

/** A round's team score, or null while it isn't played by both (or one gave up on it). */
export function teamScores(g: GameRow): (RoundResult | null)[] {
  return (g.rounds ?? []).map((_, i) => {
    const a = g.host_results[i];
    const b = g.guest_results[i];
    if (a?.status !== 'done' || b?.status !== 'done') return null;
    return teamResult(a, b);
  });
}

// ---------- co-op Adventure: the team's lair rounds count on the host's phone, and on the guest's if they're in the same lair
const APPLIED = (code: string) => `quizora:coop-applied:${code}`;
export function coopCounts(g: GameRow, role: 'host' | 'guest' | 'none'): boolean {
  const lvl = g.settings.adv?.level;
  if (!lvl || role === 'none') return false;
  return role === 'host' || currentLevel(loadJourney()) === lvl;
}
/** Adds finished team rounds to this phone's journey (once each). Returns how many were new. */
export function applyCoopRounds(g: GameRow, role: 'host' | 'guest' | 'none'): number {
  if (!coopCounts(g, role)) return 0;
  const level = g.settings.adv!.level as Level;
  let done: number[] = [];
  try {
    done = JSON.parse(localStorage.getItem(APPLIED(g.id)) ?? '[]');
  } catch {
    /* ignore */
  }
  let n = 0;
  teamScores(g).forEach((r, i) => {
    if (!r || done.includes(i)) return;
    addRoundResult(level, r);
    done.push(i);
    n++;
  });
  try {
    localStorage.setItem(APPLIED(g.id), JSON.stringify(done));
  } catch {
    /* ignore */
  }
  return n;
}
