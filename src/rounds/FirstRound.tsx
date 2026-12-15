import { useEffect, useMemo, useState } from 'react';
import { useKept } from '../lib/resume';
import { t } from '../lib/i18n';
import { sfx } from '../lib/sound';
import type { ChronoEvent, RoundResult, RoundSpec } from '../lib/types';
import { useCountdown } from '../lib/useCountdown';
import { EvImage, fmtYear } from './ChronoRound';

type Spec = Extract<RoundSpec, { type: 'first' }>;

interface Props {
  spec: Spec;
  events: ChronoEvent[];
  onEnd: (r: RoundResult) => void;
  onContinue: () => void;
}

/** Two events, tap the one that happened first. 50 points + up to 50 for speed. */
export default function FirstRound({ spec, events, onEnd, onContinue }: Props) {
  const byId = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);
  const [answers, setAnswers] = useKept<boolean[]>('answers', []);
  const [score, setScore] = useKept('score', 0);
  const [timeUsed, setTimeUsed] = useKept('timeUsed', 0);
  const [i, setI] = useState(Math.min(answers.length, spec.pairs.length - 1));
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<RoundResult | null>(null);
  const pair = spec.pairs[i].map((id) => byId.get(id)!);
  const firstIdx = pair[0].year <= pair[1].year ? 0 : 1;

  const answer = (k: number, leftNow: number) => {
    if (picked !== null || result) return;
    setPicked(k);
    const ok = k === firstIdx;
    if (ok) sfx.correct();
    else sfx.wrong();
    const s = score + (ok ? 50 + Math.round((50 * leftNow) / spec.perPair) : 0);
    const a = [...answers, ok];
    const used = timeUsed + (spec.perPair - leftNow);
    setScore(s);
    setAnswers(a);
    setTimeUsed(used);
    setTimeout(() => {
      if (i + 1 < spec.pairs.length) {
        setI(i + 1);
        setPicked(null);
        return;
      }
      done(s, a, used);
    }, ok ? 1300 : 2000);
  };
  const done = (s: number, a: boolean[], used: number) => {
      const r: RoundResult = {
        status: 'done',
        score: s,
        correct: a.filter(Boolean).length,
        total: spec.pairs.length,
        errors: a.filter((x) => !x).length,
        timeUsed: Math.round(used),
      };
      setResult(r);
      sfx.finish();
      onEnd(r);
  };
  // Picked up after a reload with every pair answered: wrap up
  useEffect(() => {
    if (answers.length >= spec.pairs.length) done(score, answers, timeUsed);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const left = useCountdown(spec.perPair, picked === null && !result, () => answer(-1, 0), i);

  if (result) {
    return (
      <div className="round choice">
        <div className="card center">
          <div className="big-score">{result.score}</div>
          <div className="muted">{t('points')}</div>
          <div className="dots">
            {answers.map((a, k) => (
              <span key={k} className={a ? 'dot-ok' : 'dot-bad'}>
                {a ? '✓' : '✗'}
              </span>
            ))}
          </div>
          <p>{t('{correct} of {total} right', { correct: result.correct, total: result.total })}</p>
          <button className="btn primary wide" onClick={onContinue}>
            {t('Continue')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="round first">
      <div className="round-bar">
        <span className="pill">{t('Pair {n}/{total}', { n: i + 1, total: spec.pairs.length })}</span>
        <span className="pill">{t('{n} pts', { n: score })}</span>
      </div>
      <div className="qbar">
        <div className="qbar-fill" style={{ width: `${(left / spec.perPair) * 100}%` }} />
      </div>
      <div className="question">{t('Which came first?')}</div>
      <div className="first-pair" key={i}>
        {pair.map((e, k) => {
          let cls = 'first-card';
          if (picked !== null) cls += k === firstIdx ? ' right' : k === picked ? ' wrong' : ' dim';
          return (
            <button key={e.id} className={cls} data-sfx="off" onClick={() => answer(k, left)}>
              <EvImage ev={e} />
              <span className="first-title">{e.title}</span>
              {picked !== null && <span className="first-year">{fmtYear(e)}</span>}
            </button>
          );
        })}
        <span className="first-vs">{t('VS')}</span>
      </div>
      {picked === -1 && <div className="feedback bad center">{t("⏰ Time's up!")}</div>}
    </div>
  );
}
