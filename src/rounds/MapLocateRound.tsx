import { Icon } from '../components/Icon';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useKept } from '../lib/resume';
import { shownItems } from '../lib/generate';
import { nameOf, t, tn } from '../lib/i18n';
import { sfx } from '../lib/sound';
import MapView, { type ItemState } from '../components/MapView';
import type { MapData, MapSpec, RoundResult } from '../lib/types';
import { fmtTime, useCountdown } from '../lib/useCountdown';

interface Props {
  spec: MapSpec;
  map: MapData;
  onEnd: (r: RoundResult) => void;
  onContinue: () => void;
}

const POINTS = [100, 60, 30]; // by attempt
const MAX_TRIES = 3;

/** Puts `node` where `ph` is in a translated sentence (keeps the emphasis inside whole sentences). */
const emph = (s: string, ph: string, node: React.ReactNode) => {
  const [a, b = ''] = s.split(ph);
  return (
    <>
      {a}
      {node}
      {b}
    </>
  );
};

/** A name is shown; tap it on the map. */
export default function MapLocateRound({ spec, map, onEnd, onContinue }: Props) {
  const targets = useMemo(() => spec.items.map((id) => map.items.find((i) => i.id === id)!).filter(Boolean), [map, spec]);
  // Kept on the phone in duels, so a reload picks up where it was
  const [idx, setIdx] = useKept('idx', 0);
  const [tries, setTries] = useKept('tries', 0);
  const [done, setDone] = useKept<Record<string, ItemState>>('done', {});
  const [flash, setFlash] = useState<Record<string, ItemState>>({});
  const [score, setScore] = useKept('score', 0);
  const [errors, setErrors] = useKept('errors', 0);
  const [result, setResult] = useState<RoundResult | null>(null);
  const busy = useRef(false);

  const finish = (s: number, correct: number, errs: number, leftNow: number, gaveUp = false) => {
    if (result) return;
    const all = correct === targets.length;
    const r: RoundResult = {
      status: 'done',
      score: s + (all ? Math.round(leftNow * 3) : 0),
      correct,
      total: targets.length,
      errors: errs,
      timeUsed: Math.round(spec.timeLimit - leftNow),
      gaveUp,
    };
    setResult(r);
    sfx.finish();
    onEnd(r);
  };

  const correctCount = (d: Record<string, ItemState>) =>
    Object.values(d).filter((s) => s === 'found' || s === 'partial').length;

  const left = useCountdown(spec.timeLimit, !result, () => finish(score, correctCount(done), errors, 0));
  const target = targets[idx];

  const next = (newDone: Record<string, ItemState>, newScore: number, errs: number) => {
    setDone(newDone);
    setScore(newScore);
    setTries(0);
    if (idx + 1 >= targets.length) finish(newScore, correctCount(newDone), errs, left);
    else setIdx(idx + 1);
  };

  const onTap = (id: string) => {
    if (result || busy.current || !target || done[id]) return;
    if (id === target.id) {
      sfx.correct();
      next({ ...done, [id]: tries === 0 ? 'found' : 'partial' }, score + POINTS[tries], errors);
      return;
    }
    sfx.wrong();
    const errs = errors + 1;
    setErrors(errs);
    const nt = tries + 1;
    setTries(nt);
    if (nt >= MAX_TRIES) {
      // Show where it was, then move on
      busy.current = true;
      setFlash({ [target.id]: 'hint', [id]: 'wrong' });
      setTimeout(() => {
        busy.current = false;
        setFlash({});
        next({ ...done, [target.id]: 'missed' }, score, errs);
      }, 1300);
    } else {
      setFlash({ [id]: 'wrong' });
      setTimeout(() => setFlash({}), 500);
    }
  };

  // Reloaded while a missed place was being shown: move on from it
  useEffect(() => {
    if (tries >= MAX_TRIES && target && !done[target.id]) next({ ...done, [target.id]: 'missed' }, score, errors);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const only = useMemo(() => shownItems(map, spec), [map, spec]);
  const states: Record<string, ItemState> = { ...done, ...flash };
  if (result) for (const x of targets) if (!done[x.id]) states[x.id] = 'missed';
  const labels: Record<string, boolean> = {};
  for (const x of targets) if (done[x.id] || result) labels[x.id] = true;

  return (
    <div className="round">
      <div className="round-bar">
        <span className={`timer ${left < 10 && !result ? 'low' : ''}`}><Icon name="clock" size={16} /> {fmtTime(left)}</span>
        <span className="pill">
          {Math.min(idx + 1, targets.length)}/{targets.length}
        </span>
        <span className="pill">{t('{n} pts', { n: score })}</span>
        {!result && (
          <button className="btn small ghost" onClick={() => finish(score, correctCount(done), errors, left, true)}>
            {t('Give up')}
          </button>
        )}
      </div>
      {!result && target && (
        <div className="prompt">
          {emph(t('Find {name}'), '{name}', <strong>{nameOf(target)}</strong>)}
          {tries > 0 && <span className="tries"> · {tn(MAX_TRIES - tries, '{n} try left', '{n} tries left')}</span>}
        </div>
      )}
      <MapView map={map} states={states} labels={labels} onTap={result ? undefined : onTap} only={only} />
      {result && (
        <div className="round-foot">
          <div className="result-line">
            <strong>{t('{n} pts', { n: result.score })}</strong> ·{' '}
            {t('{found}/{total} found', { found: result.correct, total: result.total })} ·{' '}
            {tn(result.errors, '{n} wrong tap', '{n} wrong taps')}
          </div>
          <button className="btn primary" onClick={onContinue}>
            {t('Continue')}
          </button>
        </div>
      )}
    </div>
  );
}
