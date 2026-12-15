import { useEffect, useRef, useState } from 'react';
import { useResume } from './resume';

/**
 * Counts down from `seconds` while `running`. Calls onEnd once at zero. Restarts when `resetKey` changes.
 * In a duel round that can be resumed, `keep` names the clock so its deadline survives a reload.
 */
export function useCountdown(seconds: number, running: boolean, onEnd: () => void, resetKey: unknown = 0, keep = 'clock') {
  const store = useResume();
  const name = `clock:${keep}`;
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const remaining = useRef<number | null>(null);
  if (remaining.current === null) {
    remaining.current = seconds;
    // Picking up a round: the clock kept running while the page was away
    const saved = store?.restored ? store.get<{ k: string; end: number }>(name) : undefined;
    if (saved && saved.k === JSON.stringify(resetKey)) remaining.current = Math.max(0, (saved.end - Date.now()) / 1000);
  }
  const [left, setLeft] = useState(remaining.current);
  const lastKey = useRef(resetKey);

  if (lastKey.current !== resetKey) {
    lastKey.current = resetKey;
    remaining.current = seconds;
  }

  useEffect(() => {
    setLeft(remaining.current!);
    if (!running) return;
    const deadline = performance.now() + remaining.current! * 1000;
    store?.set(name, { k: JSON.stringify(resetKey), end: Date.now() + remaining.current! * 1000 });
    const t = setInterval(() => {
      const l = Math.max(0, (deadline - performance.now()) / 1000);
      remaining.current = l;
      setLeft(l);
      if (l <= 0) {
        clearInterval(t);
        endRef.current();
      }
    }, 100);
    return () => clearInterval(t);
  }, [running, resetKey]);

  return left;
}

export const fmtTime = (s: number) => {
  const t = Math.ceil(s);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};
