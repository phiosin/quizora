import { createContext, useContext } from 'react';
import { t } from './i18n';
import type { RoundSpec } from './types';

/**
 * Power-ups for boss fights. Earned with stars beyond the boss goal (every 2 extra stars = 1, at most 2), picked at
 * the boss's door, used once each during the fight. They work on questions, so only in rounds that have them:
 * multiple choice (quiz, odd one out, image, capitals, sudden death, blitz), music and "which came first?".
 * Never double points.
 */
export type PowerUp = 'second' | 'swap' | 'fifty';
export const POWER_MAX = 2;
export const STARS_PER_POWER = 2;

export const POWERUPS: { id: PowerUp; icon: string; name: string; what: string }[] = [
  { id: 'second', icon: '♥', name: t('Second chance'), what: t('One wrong answer doesn’t count') },
  { id: 'swap', icon: '⇄', name: t('Swap'), what: t('Replace a question you don’t like') },
  { id: 'fifty', icon: '½', name: t('50:50'), what: t('Two wrong answers vanish') },
];
export const powerInfo = (p: PowerUp) => POWERUPS.find((x) => x.id === p)!;

/** Power-ups earned with these stars at a level whose boss needs `goal`. */
export const powerUpsEarned = (stars: number, goal: number) => Math.min(POWER_MAX, Math.floor(Math.max(0, stars - goal) / STARS_PER_POWER));

/** Which power-ups a round can use. */
export function powersFor(spec: RoundSpec): PowerUp[] {
  if (spec.type === 'choice') return spec.mode === 'blitz' ? ['swap', 'fifty'] : ['second', 'swap', 'fifty'];
  if (spec.type === 'music') return ['second', 'swap', 'fifty'];
  if (spec.type === 'first') return ['second', 'swap'];
  return [];
}

/** What a round needs to use power-ups: the ones left in this fight, and a spare question for Swap. */
export interface PowerKit {
  left: PowerUp[];
  use: (p: PowerUp) => void;
  /** A spare of the same kind of round, to take a replacement question (or pair) from. */
  spare?: RoundSpec;
}
export const PowerCtx = createContext<PowerKit | null>(null);
/** The power-ups usable in this round right now (none outside boss fights). */
export function usePowers(spec: RoundSpec) {
  const kit = useContext(PowerCtx);
  const can = kit ? powersFor(spec).filter((p) => kit.left.includes(p) && (p !== 'swap' || !!kit.spare)) : [];
  return { kit, can };
}
