import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { loadPairs, type PairSet } from '../lib/banks';
import { pick, t } from '../lib/i18n';
import { useKept } from '../lib/resume';
import { sfx } from '../lib/sound';
import type { RoundResult, RoundSpec } from '../lib/types';
import { useCountdown } from '../lib/useCountdown';

type Spec = Extract<RoundSpec, { type: 'pairs' }>;
const HUES = ['#3ad1c4', '#ffb547', '#ff5fa2', '#8f7bff'];

/** Pairs: tap something on the left, then its partner on the right. 25 points per right pair. */
export default function PairsRound({ spec, onEnd, onContinue }: { spec: Spec; onEnd: (r: RoundResult) => void; onContinue: () => void }) {
  const [bank, setBank] = useState<Map<string, PairSet> | null>(null);
  useEffect(() => {
    loadPairs().then((all) => setBank(new Map(all.map((s) => [s.id, s]))));
  }, []);
  const [log, setLog] = useKept<number[]>('log', []);
  const [timeUsed, setTimeUsed] = useKept('timeUsed', 0);
  const [i, setI] = useState(Math.min(log.length, spec.sets.length - 1));
  const [links, setLinks] = useState<(number | null)[]>([null, null, null, null]); // left k → right slot
  const [sel, setSel] = useState<number | null>(null);
  const [locked, setLocked] = useState<number | null>(null);
  const [result, setResult] = useState<RoundResult | null>(null);
  const set = bank?.get(spec.sets[i].id);
  const idx = spec.sets[i].idx;
  // the right column in a shuffled order (fixed per set)
  const rightOrder = useMemo(() => [0, 1, 2, 3].sort(() => Math.random() - 0.5), [i]); // eslint-disable-line react-hooks/exhaustive-deps

  const lock = (leftNow: number) => {
    if (locked !== null) return;
    const pts = links.reduce<number>((p, r, k) => p + (r !== null && rightOrder[r] === k ? 25 : 0), 0);
    if (pts === 100) sfx.correct();
    else if (pts < 50) sfx.wrong();
    else sfx.toggle();
    setLocked(pts);
    setLog((l) => [...l, pts]);
    setTimeUsed((u) => u + (spec.perSet - leftNow));
  };
  const left = useCountdown(spec.perSet, locked === null && !result && !!set, () => lock(0), i);

  const tapLeft = (k: number) => {
    if (locked !== null) return;
    sfx.toggle();
    setSel(k);
  };
  const tapRight = (slot: number) => {
    if (locked !== null || sel === null) return;
    sfx.click();
    const next = links.map((r) => (r === slot ? null : r));
    next[sel] = slot;
    setLinks(next);
    setSel(next.findIndex((r) => r === null) >= 0 ? next.findIndex((r) => r === null) : null);
  };

  const next = () => {
    if (i + 1 < spec.sets.length) {
      setLinks([null, null, null, null]);
      setSel(null);
      setLocked(null);
      setI(i + 1);
      return;
    }
    const perfect = log.filter((p) => p === 100).length;
    const r: RoundResult = { status: 'done', score: log.reduce((a, b) => a + b, 0), correct: perfect, total: spec.sets.length, errors: spec.sets.length - perfect, timeUsed: Math.round(timeUsed) };
    setResult(r);
    sfx.finish();
    onEnd(r);
  };

  if (!set) return <div className="round"><div className="card center muted">{t('Loading…')}</div></div>;

  if (result)
    return (
      <div className="round">
        <div className="card center">
          <div className="big-score">{result.score}</div>
          <div className="muted">{t('points')}</div>
          <p>{t('{correct} of {total} perfect', { correct: result.correct, total: result.total })}</p>
          <button className="btn primary wide" onClick={onContinue}>
            {t('Continue')}
          </button>
        </div>
      </div>
    );

  const pairs = idx.map((k) => set.pairs[k]);
  return (
    <div className="round pairs">
      <div className="round-bar">
        <span className={`timer ${left < 6 ? 'low' : ''}`}>
          <Icon name="clock" size={16} /> {Math.ceil(left)}s
        </span>
        <span className="pill">{t('Set {n}/{total}', { n: i + 1, total: spec.sets.length })}</span>
        <span className="pill">{t('{n} pts', { n: log.reduce((a, b) => a + b, 0) })}</span>
      </div>
      <div className="qbar">
        <div className="qbar-fill" style={{ width: `${(left / spec.perSet) * 100}%` }} />
      </div>
      <div className="question">{pick(set.ask)}</div>
      <div className="pairs-grid" key={i}>
        <div className="pairs-col">
          {pairs.map((p, k) => {
            const r = links[k];
            const ok = locked !== null && r !== null && rightOrder[r] === k;
            return (
              <button
                key={k}
                className={`pair-item ${sel === k ? 'sel' : ''} ${locked !== null ? (ok ? 'right' : 'wrong') : ''}`}
                style={r !== null ? ({ '--pc': HUES[k] } as React.CSSProperties) : undefined}
                data-linked={r !== null}
                data-sfx="off"
                onClick={() => tapLeft(k)}
              >
                {pick(p[0])}
              </button>
            );
          })}
        </div>
        <div className="pairs-col">
          {rightOrder.map((k, slot) => {
            const from = links.indexOf(slot);
            return (
              <button
                key={slot}
                className={`pair-item ${locked !== null ? 'shown' : ''}`}
                style={from >= 0 ? ({ '--pc': HUES[from] } as React.CSSProperties) : undefined}
                data-linked={from >= 0}
                data-sfx="off"
                onClick={() => tapRight(slot)}
              >
                {pick(pairs[k][1])}
                {locked !== null && <small className="pair-truth">← {pick(pairs[k][0])}</small>}
              </button>
            );
          })}
        </div>
      </div>
      {locked === null ? (
        <button className="btn primary wide big" data-sfx="off" disabled={links.some((r) => r === null)} onClick={() => lock(left)}>
          {t('🔒 Lock in')}
        </button>
      ) : (
        <>
          <div className={`feedback ${locked === 100 ? 'ok' : locked < 50 ? 'bad' : ''} center`}>{t('+{p} points', { p: locked })}</div>
          <button className="btn primary wide" onClick={next} autoFocus>
            {i + 1 >= spec.sets.length ? t('See results') : t('Next →')}
          </button>
        </>
      )}
    </div>
  );
}
