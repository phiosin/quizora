import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';
import { loadNumbers, type NumSet } from '../lib/banks';
import { pick, t } from '../lib/i18n';
import { useKept } from '../lib/resume';
import { sfx } from '../lib/sound';
import type { RoundResult, RoundSpec } from '../lib/types';
import { useCountdown } from '../lib/useCountdown';

type Spec = Extract<RoundSpec, { type: 'rank' }>;
const fmt = (v: number) => v.toLocaleString(undefined, { maximumFractionDigits: 2 });

/** Rank it: five things, tap them from the most to the least. 20 points for each one in its right place. */
export default function RankRound({ spec, onEnd, onContinue }: { spec: Spec; onEnd: (r: RoundResult) => void; onContinue: () => void }) {
  const [sets, setSets] = useState<Map<string, NumSet> | null>(null);
  useEffect(() => {
    loadNumbers().then((all) => setSets(new Map(all.map((s) => [s.id, s]))));
  }, []);
  const [log, setLog] = useKept<number[]>('log', []); // points per set
  const [timeUsed, setTimeUsed] = useKept('timeUsed', 0);
  const [i, setI] = useState(Math.min(log.length, spec.sets.length - 1));
  const [order, setOrder] = useState<string[]>([]);
  const [locked, setLocked] = useState<number | null>(null);
  const [result, setResult] = useState<RoundResult | null>(null);

  const s = sets?.get(spec.sets[i].set);
  const items = s ? spec.sets[i].ids.map((id) => s.items.find((x) => x.id === id)!).filter(Boolean) : [];
  const right = [...items].sort((a, b) => b.value - a.value).map((x) => x.id);

  const lock = (leftNow: number) => {
    if (locked !== null || !s) return;
    // anything not tapped in time goes to the end in the order shown
    const full = [...order, ...items.map((x) => x.id).filter((id) => !order.includes(id))];
    setOrder(full);
    const pts = full.reduce((p, id, k) => p + (right[k] === id ? 20 : 0), 0);
    if (pts === 100) sfx.correct();
    else if (pts < 40) sfx.wrong();
    else sfx.toggle();
    setLocked(pts);
    setLog((l) => [...l, pts]);
    setTimeUsed((u) => u + (spec.perSet - leftNow));
  };
  const left = useCountdown(spec.perSet, locked === null && !result && !!s, () => lock(0), i);

  const tap = (id: string) => {
    if (locked !== null) return;
    sfx.toggle();
    if (order.includes(id)) setOrder(order.slice(0, order.indexOf(id)));
    else setOrder([...order, id]);
  };

  const next = () => {
    if (i + 1 < spec.sets.length) {
      setOrder([]);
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

  if (!s) return <div className="round"><div className="card center muted">{t('Loading…')}</div></div>;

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

  const unit = pick(s.unit);
  // after locking: show the right order with values; before: the items in the order shown
  const shown = locked !== null ? right.map((id) => items.find((x) => x.id === id)!) : items;
  return (
    <div className="round rank">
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
      <div className="question">{pick(s.rank)}</div>
      <div className="muted small center">{locked === null ? t('Tap them in order. Tap again to undo.') : t('The right order:')}</div>
      <div className="rank-list" key={i}>
        {shown.map((it, k) => {
          const n = order.indexOf(it.id);
          const ok = locked !== null && order[k] === it.id;
          return (
            <button key={it.id} className={`rank-item ${n >= 0 && locked === null ? 'on' : ''} ${locked !== null ? (ok ? 'right' : 'wrong') : ''}`} data-sfx="off" onClick={() => tap(it.id)}>
              <span className="rank-n">{locked !== null ? k + 1 : n >= 0 ? n + 1 : ''}</span>
              <span className="rank-name">{pick(it.name)}</span>
              {locked !== null && (
                <span className="rank-val">
                  {fmt(it.value)} {unit}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {locked === null ? (
        <button className="btn primary wide big" data-sfx="off" disabled={order.length < items.length} onClick={() => lock(left)}>
          {t('🔒 Lock in')}
        </button>
      ) : (
        <>
          <div className={`feedback ${locked === 100 ? 'ok' : locked < 40 ? 'bad' : ''} center`}>{t('+{p} points', { p: locked })}</div>
          <button className="btn primary wide" onClick={next} autoFocus>
            {i + 1 >= spec.sets.length ? t('See results') : t('Next →')}
          </button>
        </>
      )}
    </div>
  );
}
