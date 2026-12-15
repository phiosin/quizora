import { Icon } from '../components/Icon';
import { useMemo, useState } from 'react';
import { useKept } from '../lib/resume';
import { t } from '../lib/i18n';
import { sfx } from '../lib/sound';
import type { ChronoEvent, RoundResult, RoundSpec } from '../lib/types';
import { useCountdown } from '../lib/useCountdown';
import { EvImage, fmtYear } from './ChronoRound';

type Spec = Extract<RoundSpec, { type: 'year' }>;

interface Props {
  spec: Spec;
  events: ChronoEvent[];
  onEnd: (r: RoundResult) => void;
  onContinue: () => void;
}

/** Points for a guess: full points within a quarter of the tolerance, then down to 0 at 3× the tolerance. */
export function yearPoints(off: number, tol: number) {
  if (off <= tol / 4) return 100;
  return Math.max(0, Math.round(100 * (1 - (off - tol / 4) / (2.75 * tol))));
}
const yearText = (y: number) => (y < 0 ? t('{n} BC', { n: -y }) : String(y));

/** Slide to the year an event happened. Close is good, spot on is best. */
export default function YearRound({ spec, events, onEnd, onContinue }: Props) {
  const byId = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);
  // Kept on the phone in duels, so a reload picks up where it was
  const [log, setLog] = useKept<{ off: number; pts: number }[]>('log', []);
  const [locked, setLocked] = useKept<{ off: number; pts: number } | null>('locked', null);
  const [timeUsed, setTimeUsed] = useKept('timeUsed', 0);
  const [i, setI] = useState(Math.min(locked ? log.length - 1 : log.length, spec.events.length - 1));
  const [lo, hi] = spec.ranges[i];
  const [guess, setGuess] = useState(() => Math.round((lo + hi) / 2));
  const [result, setResult] = useState<RoundResult | null>(null);
  const ev = byId.get(spec.events[i])!;
  const tol = spec.tol[i];

  const lock = (leftNow: number) => {
    if (locked) return;
    const off = Math.abs(guess - ev.year);
    const pts = yearPoints(off, tol);
    if (off <= tol) sfx.correct();
    else sfx.wrong();
    setLocked({ off, pts });
    setLog((l) => [...l, { off, pts }]);
    setTimeUsed((u) => u + (spec.perEvent - leftNow));
  };
  const left = useCountdown(spec.perEvent, !locked && !result, () => lock(0), i);

  const next = () => {
    if (i + 1 < spec.events.length) {
      const [a, b] = spec.ranges[i + 1];
      setGuess(Math.round((a + b) / 2));
      setLocked(null);
      setI(i + 1);
      return;
    }
    const all = log;
    const r: RoundResult = {
      status: 'done',
      score: all.reduce((s, x) => s + x.pts, 0),
      correct: all.filter((x, k) => x.off <= spec.tol[k]).length,
      total: spec.events.length,
      errors: all.filter((x, k) => x.off > spec.tol[k]).length,
      timeUsed: Math.round(timeUsed),
    };
    setResult(r);
    sfx.finish();
    onEnd(r);
  };

  const total = log.reduce((s, x) => s + x.pts, 0);

  if (result) {
    return (
      <div className="round">
        <div className="card center">
          <div className="big-score">{result.score}</div>
          <div className="muted">{t('points')}</div>
          <div className="year-sum">
            {spec.events.map((id, k) => {
              const e = byId.get(id)!;
              return (
                <div key={id} className={`path-sum-row ${log[k].off <= spec.tol[k] ? 'ok' : 'bad'}`}>
                  <span>{e.title}</span>
                  <strong>
                    {fmtYear(e)} · {log[k].off === 0 ? '✓' : `±${log[k].off}`}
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
  }

  const nudge = (d: number) => !locked && setGuess((g) => Math.min(hi, Math.max(lo, g + d)));
  const step = hi - lo > 600 ? 10 : 1;
  const pos = (y: number) => `${((y - lo) / (hi - lo)) * 100}%`;

  return (
    <div className="round year">
      <div className="round-bar">
        <span className={`timer ${left < 6 ? 'low' : ''}`}><Icon name="clock" size={16} /> {Math.ceil(left)}s</span>
        <span className="pill">{t('Event {n}/{total}', { n: i + 1, total: spec.events.length })}</span>
        <span className="pill">{t('{n} pts', { n: total })}</span>
      </div>
      <div className="qbar">
        <div className="qbar-fill" style={{ width: `${(left / spec.perEvent) * 100}%` }} />
      </div>

      <div className="year-card" key={i}>
        <EvImage ev={ev} />
        <div className="year-card-text">
          <strong>{ev.title}</strong>
          <small>{ev.sub}</small>
        </div>
      </div>

      <div className={`year-guess ${locked ? (locked.off <= tol ? 'ok' : 'bad') : ''}`}>{yearText(guess)}</div>
      <div className="year-track">
        <input
          type="range"
          min={lo}
          max={hi}
          value={guess}
          disabled={!!locked}
          onChange={(e) => setGuess(Number(e.target.value))}
          aria-label={t('Year')}
        />
        {locked && <span className="year-true" style={{ left: pos(ev.year) }} title={fmtYear(ev)} />}
        <div className="year-ends">
          <span>{yearText(lo)}</span>
          <span>{yearText(hi)}</span>
        </div>
      </div>
      {!locked ? (
        <>
          <div className="year-nudge">
            <button className="btn small ghost" onClick={() => nudge(-10 * step)}>
              −{10 * step}
            </button>
            <button className="btn small ghost" onClick={() => nudge(-step)}>
              −{step}
            </button>
            <button className="btn small ghost" onClick={() => nudge(step)}>
              +{step}
            </button>
            <button className="btn small ghost" onClick={() => nudge(10 * step)}>
              +{10 * step}
            </button>
          </div>
          <button className="btn primary wide big" data-sfx="off" onClick={() => lock(left)}>
            {t('🔒 Lock in')}
          </button>
        </>
      ) : (
        <>
          <div className={`feedback ${locked.off <= tol ? 'ok' : 'bad'} center`}>
            {locked.off === 0
              ? t('🎯 Spot on! {year}. +{p}', { year: fmtYear(ev), p: locked.pts })
              : t('It was {year}: {n} years off. +{p}', { year: fmtYear(ev), n: locked.off, p: locked.pts })}
          </div>
          <button className="btn primary wide" onClick={next} autoFocus>
            {i + 1 >= spec.events.length ? t('See results') : t('Next →')}
          </button>
        </>
      )}
    </div>
  );
}
