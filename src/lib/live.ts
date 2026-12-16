import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { supa } from './backend';

/**
 * Live duels: both players online in the same match share their state over a Realtime presence channel
 * (no table). In a round they answer each question together; whoever finishes first watches the other.
 */
export type LivePhase = 'match' | 'lobby' | 'playing' | 'done' | 'left';
export interface LiveState {
  role: 'host' | 'guest';
  name: string;
  round: number;
  phase: LivePhase;
  /** Questions answered so far in this round (multiple choice), and the picks (-1 = time ran out). */
  answered: number;
  picks: number[];
  score: number;
  /** Ticks with every update, so presence always sees a change. */
  n: number;
}

/** Joins the match's live channel. `them` is the other player's latest state while they're online. */
export function useLive(code: string, role: 'host' | 'guest' | 'none', name: string) {
  const [them, setThem] = useState<LiveState | null>(null);
  const mine = useRef<LiveState>({ role: role === 'none' ? 'host' : role, name, round: -1, phase: 'match', answered: 0, picks: [], score: 0, n: 0 });
  const ch = useRef<ReturnType<NonNullable<typeof supa>['channel']> | null>(null);
  const joined = useRef(false);
  useEffect(() => {
    if (!supa || role === 'none') return;
    const c = supa.channel(`live-${code}`, { config: { presence: { key: role } } });
    ch.current = c;
    c.on('presence', { event: 'sync' }, () => {
      const st = c.presenceState<LiveState>();
      const other = st[role === 'host' ? 'guest' : 'host'] ?? [];
      // Updates can arrive as join-before-leave, and a player may have two tabs open: take the newest
      // state, preferring one in our round
      const score = (m: LiveState) => (m.round === mine.current.round ? 1e9 : 0) + m.n;
      const last = other.length ? other.reduce((a, m) => (score(m) > score(a) ? m : a)) : undefined;
      setThem(last ? ({ ...last } as LiveState) : null);
    }).subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        joined.current = true;
        void c.track(mine.current);
      }
    });
    return () => {
      joined.current = false;
      ch.current = null;
      void supa!.removeChannel(c);
    };
  }, [code, role]);
  const update = (patch: Partial<LiveState>) => {
    mine.current = { ...mine.current, ...patch, n: mine.current.n + 1 };
    if (joined.current && ch.current) void ch.current.track(mine.current);
  };
  return { them, update, mine };
}

/** Given to a round while both players play it live. */
export interface LiveCtxValue {
  round: number;
  /** Teammates, not opponents: show their answers once both have answered. */
  coop?: boolean;
  /** The other player's state in this round, or null once they left. */
  them: LiveState | null;
  report: (answered: number, picks: number[], score: number) => void;
}
export const LiveCtx = createContext<LiveCtxValue | null>(null);
export const useLiveRound = () => useContext(LiveCtx);

/** The other player has answered question i (or is no longer playing along). */
export const theyAre = (them: LiveState | null, round: number, i: number) => !them || them.round !== round || them.phase !== 'playing' || them.answered > i;
