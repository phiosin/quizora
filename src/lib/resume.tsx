import { createContext, useContext, useEffect, useState } from 'react';

/**
 * Lets a duel round survive a reload: while a round is played, its progress
 * (answers so far, score, the clock) is kept on this phone. Coming back to a
 * round that was started but not finished picks it up where it was left.
 * Clocks keep running while the page is away, so a reload buys no time.
 */
const PREFIX = 'quizora:resume:';
const MAX_AGE = 3 * 24 * 3600 * 1000;

type Saved = { at: number; v: Record<string, unknown> };

export interface ResumeStore {
  /** True when this round was started before and is being picked up again. */
  restored: boolean;
  get<T>(name: string): T | undefined;
  set(name: string, value: unknown): void;
}

function read(key: string): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(PREFIX + key) || 'null');
    return s && typeof s === 'object' && s.v ? s : null;
  } catch {
    return null;
  }
}

export function hasResume(key: string) {
  const s = read(key);
  return !!s && Date.now() - s.at < MAX_AGE;
}

export function clearResume(key: string) {
  try {
    localStorage.removeItem(PREFIX + key);
    // Tidy up rounds that were never finished
    for (let k = localStorage.length - 1; k >= 0; k--) {
      const name = localStorage.key(k);
      if (!name?.startsWith(PREFIX)) continue;
      const s = read(name.slice(PREFIX.length));
      if (!s || Date.now() - s.at > MAX_AGE) localStorage.removeItem(name);
    }
  } catch {
    /* ignore */
  }
}

export function makeResumeStore(key: string, restore: boolean): ResumeStore {
  const saved = restore ? read(key) : null;
  const v: Record<string, unknown> = saved?.v ?? {};
  const write = () => {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify({ at: Date.now(), v }));
    } catch {
      /* full or private mode: the round just can't be resumed */
    }
  };
  if (!saved) write();
  return {
    restored: !!saved,
    get: <T,>(name: string) => v[name] as T | undefined,
    set: (name, value) => {
      v[name] = value;
      write();
    },
  };
}

export const ResumeCtx = createContext<ResumeStore | null>(null);
export const useResume = () => useContext(ResumeCtx);

/** Like useState, but kept on the phone while a duel round is played. */
export function useKept<T>(name: string, init: T | (() => T)) {
  const store = useResume();
  const [value, setValue] = useState<T>(() => {
    const got = store?.restored ? store.get<T>(name) : undefined;
    if (got !== undefined) return got;
    return typeof init === 'function' ? (init as () => T)() : init;
  });
  useEffect(() => {
    store?.set(name, value);
  }, [store, name, value]);
  return [value, setValue] as const;
}
