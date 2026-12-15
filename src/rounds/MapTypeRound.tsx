import { Icon } from '../components/Icon';
import { useMemo, useRef, useState } from 'react';
import { useKept } from '../lib/resume';
import { shownItems } from '../lib/generate';
import { nameOf, t, tn } from '../lib/i18n';
import { sfx } from '../lib/sound';
import MapView, { type ItemState } from '../components/MapView';
import { exactMatch, fuzzyMatch } from '../lib/text';
import type { MapData, MapSpec, RoundResult } from '../lib/types';
import { fmtTime, useCountdown } from '../lib/useCountdown';

interface Props {
  spec: MapSpec;
  map: MapData;
  onEnd: (r: RoundResult) => void;
  onContinue: () => void;
}

export function mapTypeScore(correct: number, errors: number, left: number, all: boolean) {
  return Math.max(0, correct * 100 - errors * 20 + (all ? Math.round(left * 3) : 0));
}

/** Highlighted items in red; type their names. */
export default function MapTypeRound({ spec, map, onEnd, onContinue }: Props) {
  const targets = useMemo(() => map.items.filter((i) => spec.items.includes(i.id)), [map, spec]);
  // Kept on the phone in duels, so a reload picks up where it was
  const [found, setFound] = useKept<string[]>('found', []);
  const [errors, setErrors] = useKept('errors', 0);
  const [input, setInput] = useState('');
  const [msg, setMsg] = useState<{ text: string; kind: 'ok' | 'bad' | 'info' } | null>(null);
  const [result, setResult] = useState<RoundResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const finish = (foundNow: string[], errs: number, leftNow: number, gaveUp = false) => {
    if (result) return;
    const all = foundNow.length === targets.length;
    const r: RoundResult = {
      status: 'done',
      score: mapTypeScore(foundNow.length, errs, leftNow, all),
      correct: foundNow.length,
      total: targets.length,
      errors: errs,
      timeUsed: Math.round(spec.timeLimit - leftNow),
      gaveUp,
    };
    setResult(r);
    sfx.finish();
    inputRef.current?.blur();
    onEnd(r);
  };

  const left = useCountdown(spec.timeLimit, !result, () => finish(found, errors, 0));

  const accept = (id: string) => {
    const next = [...found, id];
    sfx.correct();
    setFound(next);
    setInput('');
    setMsg({ text: `✓ ${nameOf(targets.find((x) => x.id === id)!)}`, kind: 'ok' });
    if (next.length === targets.length) finish(next, errors, left);
  };

  const remaining = targets.filter((t) => !found.includes(t.id));

  const onChange = (v: string) => {
    setInput(v);
    const hit = exactMatch(v, remaining);
    if (hit) accept(hit.id);
  };

  const submit = () => {
    if (!input.trim()) return;
    const hit = fuzzyMatch(input, remaining);
    if (hit) return accept(hit.id);
    if (fuzzyMatch(input, targets)) {
      setMsg({ text: t('Already found that one'), kind: 'info' });
      setInput('');
      return;
    }
    sfx.wrong();
    setErrors((e) => e + 1);
    setMsg({ text: t('✗ “{input}” isn’t one of the red ones', { input: input.trim() }), kind: 'bad' });
    setInput('');
  };

  const only = useMemo(() => shownItems(map, spec), [map, spec]);
  const states: Record<string, ItemState> = {};
  for (const x of targets) states[x.id] = found.includes(x.id) ? 'found' : result ? 'missed' : 'target';
  const labels: Record<string, boolean> = {};
  for (const x of targets) if (found.includes(x.id) || result) labels[x.id] = true;

  return (
    <div className="round">
      <div className="round-bar">
        <span className={`timer ${left < 10 && !result ? 'low' : ''}`}><Icon name="clock" size={16} /> {fmtTime(left)}</span>
        <span className="pill">{t('{found}/{total} found', { found: found.length, total: targets.length })}</span>
        <span className="pill bad">{errors} ✗</span>
        {!result && (
          <button className="btn small ghost" onClick={() => finish(found, errors, left, true)}>
            {t('Give up')}
          </button>
        )}
      </div>
      <MapView map={map} states={states} labels={labels} focus={spec.items} only={only} />
      {result ? (
        <div className="round-foot">
          <div className="result-line">
            <strong>{t('{n} pts', { n: result.score })}</strong> · {result.correct}/{result.total} ·{' '}
            {tn(result.errors, '{n} error', '{n} errors')}
          </div>
          <button className="btn primary" onClick={onContinue}>
            {t('Continue')}
          </button>
        </div>
      ) : (
        <div className="round-foot">
          <div className={`feedback ${msg?.kind ?? ''}`}>{msg?.text ?? t('Type the names of the red ones (English, German or Spanish)')}</div>
          <form
            className="type-row"
            onSubmit={(e) => {
              e.preventDefault();
              // Keep the keyboard open for the next answer (a finished step still closes it)
              inputRef.current?.focus();
              submit();
            }}
          >
            <input
              ref={inputRef}
              autoFocus
              value={input}
              onChange={(e) => onChange(e.target.value)}
              placeholder={map.kind === 'line' ? t('River name…') : t('Name…')}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="send"
            />
            <button className="btn primary" type="submit" onPointerDown={(e) => e.preventDefault()}>
              ↵
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
