import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { loadNumbers, type NumItem, type NumSet } from '../lib/banks';
import { pick, t } from '../lib/i18n';
import { useKept } from '../lib/resume';
import { sfx } from '../lib/sound';
import type { RoundResult, RoundSpec } from '../lib/types';
import { useCountdown } from '../lib/useCountdown';

type Spec = Extract<RoundSpec, { type: 'number' }>;

/** Points for a guess: 100 within 10 %, down to 0 at 2.5× off (either way). Within 25 % counts as right. */
export function closePoints(guess: number, value: number) {
  const r = Math.abs(Math.log(Math.max(guess, 1e-9) / value));
  const full = Math.log(1.1);
  const zero = Math.log(2.5);
  return r <= full ? 100 : Math.max(0, Math.round(100 * (1 - (r - full) / (zero - full))));
}
const near = (guess: number, value: number) => Math.abs(Math.log(Math.max(guess, 1e-9) / value)) <= Math.log(1.25);
/** Two significant digits, so the slider shows round numbers. */
const round2 = (v: number) => {
  if (v <= 0) return 0;
  const p = Math.pow(10, Math.floor(Math.log10(v)) - 1);
  return Math.round(v / p) * p;
};
const fmt = (v: number) => v.toLocaleString(undefined, { maximumFractionDigits: 2 });

/** Close Call: how tall, how many, how much? Slide to your guess; close is good, within 10 % is perfect. */
export default function NumberRound({ spec, onEnd, onContinue }: { spec: Spec; onEnd: (r: RoundResult) => void; onContinue: () => void }) {
  const [sets, setSets] = useState<Map<string, NumSet> | null>(null);
  useEffect(() => {
    loadNumbers().then((all) => setSets(new Map(all.map((s) => [s.id, s]))));
  }, []);
  const [log, setLog] = useKept<{ guess: number; pts: number }[]>('log', []);
  const [locked, setLocked] = useKept<{ guess: number; pts: number } | null>('locked', null);
  const [timeUsed, setTimeUsed] = useKept('timeUsed', 0);
  const [i, setI] = useState(Math.min(locked ? log.length - 1 : log.length, spec.items.length - 1));
  const [pos, setPos] = useState(0.5); // slider position 0..1 (log scale)
  const [result, setResult] = useState<RoundResult | null>(null);

  const cur = useMemo(() => {
    const s = sets?.get(spec.items[i].set);
    const it = s?.items.find((x) => x.id === spec.items[i].id);
    if (!s || !it) return null;
    // the slider spans the set's own range, with room either side
    const vals = s.items.map((x) => x.value).filter((v) => v > 0);
    return { s, it, lo: Math.max(Math.min(...vals) * 0.4, 0.01), hi: Math.max(...vals) * 1.6 };
  }, [sets, spec.items, i]);
  const valueAt = (p: number) => (cur ? round2(cur.lo * Math.pow(cur.hi / cur.lo, p)) : 0);
  const guess = valueAt(pos);

  const lock = (leftNow: number) => {
    if (locked || !cur) return;
    const pts = closePoints(guess, cur.it.value);
    if (near(guess, cur.it.value)) sfx.correct();
    else sfx.wrong();
    setLocked({ guess, pts });
    setLog((l) => [...l, { guess, pts }]);
    setTimeUsed((u) => u + (spec.perItem - leftNow));
  };
  const left = useCountdown(spec.perItem, !locked && !result && !!cur, () => lock(0), i);

  const next = () => {
    if (i + 1 < spec.items.length) {
      setPos(0.5);
      setLocked(null);
      setI(i + 1);
      return;
    }
    const all = log;
    const okN = all.filter((x, k) => {
      const s = sets?.get(spec.items[k].set);
      const v = s?.items.find((y) => y.id === spec.items[k].id)?.value ?? 0;
      return near(x.guess, v);
    }).length;
    const r: RoundResult = { status: 'done', score: all.reduce((s, x) => s + x.pts, 0), correct: okN, total: spec.items.length, errors: spec.items.length - okN, timeUsed: Math.round(timeUsed) };
    setResult(r);
    sfx.finish();
    onEnd(r);
  };

  if (!cur) return <div className="round"><div className="card center muted">{t('Loading…')}</div></div>;
  const unit = pick(cur.s.unit);
  const total = log.reduce((s, x) => s + x.pts, 0);

  if (result)
    return (
      <div className="round">
        <div className="card center">
          <div className="big-score">{result.score}</div>
          <div className="muted">{t('points')}</div>
          <div className="year-sum">
            {spec.items.map((x, k) => {
              const s = sets!.get(x.set)!;
              const it = s.items.find((y) => y.id === x.id) as NumItem;
              return (
                <div key={k} className={`path-sum-row ${near(log[k].guess, it.value) ? 'ok' : 'bad'}`}>
                  <span>{pick(it.name)}</span>
                  <strong>
                    {fmt(it.value)} {pick(s.unit)} · {t('you: {n}', { n: fmt(log[k].guess) })}
                  </strong>
                </div>
              );
            })}
          </div>
          <button className="btn primary wide" onClick={onContinue}>
            {t('Continue')}
          </button>
        </div>
      </div>
    );

  const ok = locked && near(locked.guess, cur.it.value);
  return (
    <div className="round year">
      <div className="round-bar">
        <span className={`timer ${left < 6 ? 'low' : ''}`}>
          <Icon name="clock" size={16} /> {Math.ceil(left)}s
        </span>
        <span className="pill">{t('Question {n}/{total}', { n: i + 1, total: spec.items.length })}</span>
        <span className="pill">{t('{n} pts', { n: total })}</span>
      </div>
      <div className="qbar">
        <div className="qbar-fill" style={{ width: `${(left / spec.perItem) * 100}%` }} />
      </div>
      <div className="question" key={i}>
        {pick(cur.s.how).replace('{x}', pick(cur.it.name))}
      </div>
      <div className={`year-guess ${locked ? (ok ? 'ok' : 'bad') : ''}`}>
        {fmt(locked ? locked.guess : guess)} <small>{unit}</small>
      </div>
      <div className="year-track">
        <input type="range" min={0} max={1000} value={Math.round(pos * 1000)} disabled={!!locked} onChange={(e) => setPos(Number(e.target.value) / 1000)} aria-label={unit} />
        {locked && <span className="year-true" style={{ left: `${(Math.log(cur.it.value / cur.lo) / Math.log(cur.hi / cur.lo)) * 100}%` }} />}
        <div className="year-ends">
          <span>{fmt(round2(cur.lo))}</span>
          <span>{fmt(round2(cur.hi))}</span>
        </div>
      </div>
      {!locked ? (
        <>
          <div className="year-nudge">
            {([[-0.05, '◀◀'], [-0.01, '◀'], [0.01, '▶'], [0.05, '▶▶']] as const).map(([d, label]) => (
              <button key={d} className="btn small ghost" onClick={() => setPos((p) => Math.min(1, Math.max(0, p + d)))}>
                {label}
              </button>
            ))}
          </div>
          <button className="btn primary wide big" data-sfx="off" onClick={() => lock(left)}>
            {t('🔒 Lock in')}
          </button>
        </>
      ) : (
        <>
          <div className={`feedback ${ok ? 'ok' : 'bad'} center`}>
            {t('It’s {value} {unit}. +{p}', { value: fmt(cur.it.value), unit, p: locked.pts })}
          </div>
          <button className="btn primary wide" onClick={next} autoFocus>
            {i + 1 >= spec.items.length ? t('See results') : t('Next →')}
          </button>
        </>
      )}
    </div>
  );
}
