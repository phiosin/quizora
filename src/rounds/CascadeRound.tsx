import { CatIcon, Icon } from '../components/Icon';
import { useMemo, useRef, useState } from 'react';
import { useKept } from '../lib/resume';
import { answerName, type CascadeSet } from '../lib/cascade';
import { CATEGORIES } from '../lib/categories';
import { pick, t } from '../lib/i18n';
import { sfx } from '../lib/sound';
import { fuzzyMatch } from '../lib/text';
import type { RoundResult, RoundSpec } from '../lib/types';
import { useCountdown } from '../lib/useCountdown';

type Spec = Extract<RoundSpec, { type: 'cascade' }>;

interface Props {
  spec: Spec;
  sets: Map<string, CascadeSet>;
  onEnd: (r: RoundResult) => void;
  onContinue: () => void;
}

/** Points per answer, and a bonus per answer when a step is complete. */
export const CASCADE_POINTS = 25;
const STEP_BONUS = 10;
/** Most points in a round (1 + 2 + … + 6 answers, all steps complete). */
export const cascadeMax = (spec: Spec) => spec.steps.reduce((s, st) => s + st.n * (CASCADE_POINTS + STEP_BONUS), 0);

const themeOf = (th?: string) => CATEGORIES.find((c) => c.kind === 'trivia' && c.trivia === th && !c.hidden);

interface StepResult {
  found: number[];
  done: boolean;
}

/** Name 1 answer, then 2, … then 6: each step from one set. */
export default function CascadeRound({ spec, sets, onEnd, onContinue }: Props) {
  // Kept on the phone in duels, so a reload picks up where it was
  const [found, setFound] = useKept<number[]>('found', []);
  const [results, setResults] = useKept<StepResult[]>('results', []);
  const [over, setOver] = useKept<StepResult | null>('over', null); // step finished, showing the other answers
  const [si, setSi] = useState(Math.min(results.length, spec.steps.length - 1));
  const [input, setInput] = useState('');
  const [msg, setMsg] = useState<{ text: string; kind: 'ok' | 'bad' | 'info' } | null>(null);
  const [shake, setShake] = useState(0);
  const [result, setResult] = useState<RoundResult | null>(null);
  const [timeUsed, setTimeUsed] = useKept('timeUsed', 0);
  const inputRef = useRef<HTMLInputElement>(null);

  const step = spec.steps[si];
  const set = sets.get(step.set)!;
  const limit = spec.base + spec.perAnswer * step.n;
  const items = useMemo(() => set.a.map((a, i) => ({ id: String(i), name: a[0], aliases: a.slice(1) })), [set]);
  const theme = themeOf(set.th);
  const mixed = new Set(spec.steps.map((s) => sets.get(s.set)?.th)).size > 1;

  const scoreOf = (r: StepResult, n: number) => r.found.length * CASCADE_POINTS + (r.done ? n * STEP_BONUS : 0);
  const total = results.reduce((s, r, k) => s + scoreOf(r, spec.steps[k].n), 0) + (over ? scoreOf(over, step.n) : 0);

  const endStep = (f: number[], left: number) => {
    const r = { found: f, done: f.length >= step.n };
    setOver(r);
    setTimeUsed((u) => u + (limit - left));
    if (r.done) sfx.correct();
    else sfx.wrong();
    setMsg(
      r.done
        ? { text: t('🎉 All {n}! +{p}', { n: step.n, p: scoreOf(r, step.n) }), kind: 'ok' }
        : { text: t('{n} of {total} found', { n: f.length, total: step.n }), kind: 'bad' },
    );
    inputRef.current?.blur();
  };

  const left = useCountdown(limit, !over && !result, () => endStep(found, 0), si);

  const next = () => {
    if (!over) return;
    const all = [...results, over];
    setResults(all);
    setOver(null);
    setFound([]);
    setMsg(null);
    if (si + 1 < spec.steps.length) {
      setSi(si + 1);
      setTimeout(() => inputRef.current?.focus(), 50);
      return;
    }
    const r: RoundResult = {
      status: 'done',
      score: all.reduce((s, x, k) => s + scoreOf(x, spec.steps[k].n), 0),
      correct: all.reduce((s, x) => s + x.found.length, 0),
      total: spec.steps.reduce((s, x) => s + x.n, 0),
      errors: all.filter((x) => !x.done).length,
      timeUsed: Math.round(timeUsed),
    };
    setResult(r);
    sfx.finish();
    onEnd(r);
  };

  const submit = () => {
    if (over || !input.trim()) return;
    const hit = fuzzyMatch(input, items);
    const typed = input.trim();
    setInput('');
    if (!hit) {
      sfx.wrong();
      setShake((s) => s + 1);
      setMsg({ text: t('“{input}” doesn’t count here', { input: typed }), kind: 'bad' });
      return;
    }
    const k = Number(hit.id);
    if (found.includes(k)) {
      setMsg({ text: t('You already have {name}', { name: answerName(set.a[k]) }), kind: 'info' });
      return;
    }
    const f = [...found, k];
    setFound(f);
    if (f.length >= step.n) return endStep(f, left);
    sfx.correct();
    setMsg({ text: `✓ ${answerName(set.a[k])}`, kind: 'ok' });
  };

  if (result) {
    const pct = Math.round((100 * result.score) / cascadeMax(spec));
    return (
      <div className="round">
        <div className="card center">
          <div className="big-score">{result.score}</div>
          <div className="muted">{t('points')}</div>
          <div className="pct-best">
            <div className="pct-bar">
              <div style={{ width: `${pct}%` }} />
            </div>
            {t('{pct}% of the best possible score', { pct })}
          </div>
          <p>{t('{correct} of {total} answers', { correct: result.correct, total: result.total })}</p>
          <div className="cascade-summary">
            {spec.steps.map((st, k) => {
              const s = sets.get(st.set)!;
              const r = results[k];
              return (
                <div key={k} className={`path-sum-row ${r?.done ? 'ok' : 'bad'}`}>
                  <span>
                    {st.n}× {pick(s.q)}
                  </span>
                  <strong>
                    {r?.found.length ?? 0}/{st.n}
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

  const others = over ? set.a.map((a, k) => ({ a, k })).filter((x) => !over.found.includes(x.k)) : [];

  return (
    <div className="round cascade">
      <div className="round-bar">
        <span className={`timer ${left < 6 ? 'low' : ''}`}><Icon name="clock" size={16} /> {Math.ceil(left)}s</span>
        <span className="pill">{t('Step {n}/{total}', { n: si + 1, total: spec.steps.length })}</span>
        <span className="pill">{t('{n} pts', { n: total })}</span>
        {!over && (
          <button className="btn small ghost" onClick={() => endStep(found, left)}>
            {t('Give up')}
          </button>
        )}
      </div>
      <div className="qbar">
        <div className="qbar-fill" style={{ width: `${(left / limit) * 100}%` }} />
      </div>

      <div className="cascade-body">
        <div className="cascade-ladder" aria-hidden>
          {spec.steps.map((st, k) => {
            const r = k < si ? results[k] : k === si ? over ?? { found, done: false } : null;
            return (
              <div key={k} className={`rung ${k === si ? 'on' : ''} ${k < si ? (results[k]?.done ? 'ok' : 'bad') : ''}`}>
                {Array.from({ length: st.n }, (_, j) => (
                  <span key={j} className={r && j < r.found.length ? 'got' : ''} />
                ))}
              </div>
            );
          })}
        </div>

        <div className="cascade-main" key={si}>
          {mixed && theme && (
            <span className="pill theme-pill" style={{ '--tc': theme.color } as React.CSSProperties}>
              <CatIcon c={theme} size={18} /> {theme.name}
            </span>
          )}
          <div className="cascade-ask">
            <span className="cascade-n">{t('Name {n}', { n: step.n })}</span>
            <div className="question">{pick(set.q)}</div>
          </div>
          <div className="cascade-slots">
            {Array.from({ length: step.n }, (_, j) => (
              <span key={j} className={`path-chip ${found[j] !== undefined ? 'off-0' : 'empty'}`}>
                {found[j] !== undefined ? answerName(set.a[found[j]]) : ''}
              </span>
            ))}
          </div>
          <div key={shake} className={`feedback ${msg?.kind ?? ''} ${msg?.kind === 'bad' && !over ? 'shake' : ''}`}>
            {msg?.text ?? t('Type answers in English, German or Spanish.')}
          </div>

          {over ? (
            <>
              {others.length > 0 && (
                <div className="cascade-others">
                  <span className="muted small">{over.done ? t('Also possible:') : t('Possible answers:')}</span>
                  {others.slice(0, 12).map((x) => (
                    <span key={x.k} className="path-chip off-3">
                      {answerName(x.a)}
                    </span>
                  ))}
                  {others.length > 12 && <span className="muted small">+{others.length - 12}</span>}
                </div>
              )}
              <button className="btn primary wide" onClick={next} autoFocus>
                {si + 1 >= spec.steps.length ? t('See results') : t('Next step →')}
              </button>
            </>
          ) : (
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
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('Answer…')}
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
          )}
        </div>
      </div>
    </div>
  );
}
