import { useEffect, useState } from 'react';
import { ARCADE_ROUNDS, bestScores, buildArcade, loadRun, recordScore, saveRun, TRIVIA_CATS, type SoloRun } from '../lib/arcade';
import { catById, LEVEL_ICONS, LEVEL_NAMES, LEVELS } from '../lib/categories';
import { go } from '../lib/router';
import { sfx } from '../lib/sound';
import type { Level, RoundResult, RoundSpec } from '../lib/types';
import RoundPlayer from '../rounds/RoundPlayer';
import { Logo } from './Home';

export const LEVEL_BLURB: Record<Level, string> = {
  1: 'Famous events, Western Europe',
  2: 'A bit more of Europe & the Americas',
  3: 'Asia, the Balkans, North Africa',
  4: 'Arabia, West & East Africa',
  5: 'Central Africa, the Hindu Kush',
  6: 'Everything, fast and obscure',
};

/** Pick one of the six levels. */
export function LevelPicker({ value, onChange, best }: { value: Level; onChange: (l: Level) => void; best?: Partial<Record<Level, number>> }) {
  return (
    <div className="level-grid">
      {LEVELS.map((l) => (
        <button key={l} type="button" className={`level-tile l${l} ${l === value ? 'on' : ''}`} onClick={() => onChange(l)}>
          <span className="level-icon">{LEVEL_ICONS[l]}</span>
          <strong>{LEVEL_NAMES[l]}</strong>
          <small>{LEVEL_BLURB[l]}</small>
          {best?.[l] !== undefined && <span className="level-best">Best {best[l]}</span>}
        </button>
      ))}
    </div>
  );
}

/** Strike one trivia category you don't want questions from. */
export function VetoPicker({ value, onChange, disabled }: { value: string | null; onChange: (id: string | null) => void; disabled?: boolean }) {
  return (
    <div className="veto-grid">
      {TRIVIA_CATS.map((c) => (
        <button
          key={c.id}
          type="button"
          disabled={disabled}
          className={`cat-chip k-trivia ${value === c.id ? 'vetoed' : ''}`}
          onClick={() => onChange(value === c.id ? null : c.id)}
        >
          <span className="cat-emoji">{c.emoji}</span>
          <span className="cat-name">{c.name}</span>
          {value === c.id && <span className="veto-mark">✕</span>}
        </button>
      ))}
    </div>
  );
}

/** Round list with scores; used by solo arcade. */
function RoundList({ rounds, results, next, onPlay }: { rounds: RoundSpec[]; results: (RoundResult | null)[]; next: number; onPlay: (i: number) => void }) {
  return (
    <div className="rounds">
      {rounds.map((r, i) => {
        const c = catById(r.category);
        const res = results[i];
        return (
          <div key={i} className={`round-row ${i === next ? 'next' : ''}`} onClick={() => i === next && onPlay(i)}>
            <div className="round-cat">
              <span className="cat-emoji">{c.emoji}</span>
              <div>
                <strong>{c.name}</strong>
                <small>
                  Round {i + 1}
                  {'region' in r && r.region ? ` · ${r.region}` : ''}
                </small>
              </div>
            </div>
            <div className="round-scores">
              <span className={res ? 'lead' : ''}>{res ? res.score : i === next ? '▶' : '–'}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function Arcade() {
  const [run, setRun] = useState<SoloRun | null>(() => loadRun());
  const [level, setLevel] = useState<Level>(() => run?.level ?? 1);
  const [step, setStep] = useState<'setup' | 'veto' | 'hub'>(() => (run ? 'hub' : 'setup'));
  const [veto, setVeto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [playing, setPlaying] = useState<number | null>(null);
  const [best, setBest] = useState(bestScores);
  const [newBest, setNewBest] = useState(false);

  useEffect(() => saveRun(run), [run]);

  const start = async () => {
    setBusy(true);
    setErr('');
    try {
      const rounds = await buildArcade(level, veto ? [veto] : []);
      sfx.start();
      setRun({ level, vetoed: veto, rounds, results: rounds.map(() => null), startedAt: Date.now() });
      setNewBest(false);
      setStep('hub');
    } catch (e) {
      setErr(String((e as Error).message));
    }
    setBusy(false);
  };

  const setResult = (i: number, r: RoundResult) =>
    setRun((cur) => {
      if (!cur) return cur;
      const results = [...cur.results];
      results[i] = r;
      return { ...cur, results };
    });

  // Finished: save the score once
  useEffect(() => {
    if (!run || run.recorded || !run.results.every((x) => x?.status === 'done')) return;
    const total = run.results.reduce((s, x) => s + (x?.score ?? 0), 0);
    setNewBest(recordScore(run.level, total));
    setBest(bestScores());
    setRun({ ...run, recorded: true });
  }, [run]);

  if (run && playing !== null) {
    return (
      <RoundPlayer
        key={`${run.startedAt}-${playing}`}
        spec={run.rounds[playing]}
        title={`Arcade · Round ${playing + 1} of ${run.rounds.length}`}
        onStart={() => setResult(playing, { status: 'started', score: 0, correct: 0, total: 0, errors: 0, timeUsed: 0 })}
        onEnd={(r) => setResult(playing, r)}
        onContinue={() => setPlaying(null)}
        onBack={() => setPlaying(null)}
      />
    );
  }

  if (step === 'hub' && run) {
    const next = run.results.findIndex((r) => !r);
    const done = next === -1;
    const total = run.results.reduce((s, x) => s + (x?.score ?? 0), 0);
    return (
      <div className="screen">
        <Logo />
        <button className="back" onClick={() => go('/solo')}>
          ← Back
        </button>
        <div className="card center">
          <div className="muted">
            Arcade · {LEVEL_ICONS[run.level]} {LEVEL_NAMES[run.level]}
          </div>
          <div className="big-score">{total}</div>
          <div className="muted small">
            {done ? 'Final score' : `points after ${run.results.filter(Boolean).length} of ${run.rounds.length} rounds`}
            {best[run.level] !== undefined && !newBest && ` · best ${best[run.level]}`}
          </div>
          {done && newBest && <div className="new-best">🏆 New personal best!</div>}
          {run.vetoed && <div className="muted small">No {catById(run.vetoed).name} questions</div>}
        </div>
        <RoundList rounds={run.rounds} results={run.results} next={next} onPlay={setPlaying} />
        {done ? (
          <div className="row-gap">
            <button
              className="btn primary wide big"
              onClick={() => {
                setRun(null);
                setVeto(null);
                setStep('setup');
              }}
            >
              🔁 Play again
            </button>
          </div>
        ) : (
          <>
            <button className="btn primary wide big sticky-cta" data-sfx="off" onClick={() => setPlaying(next)}>
              ▶ Play round {next + 1}
            </button>
            <p className="center small">
              <button
                className="link"
                onClick={() => {
                  if (confirm('Quit this arcade game? Its score is lost.')) {
                    setRun(null);
                    setStep('setup');
                  }
                }}
              >
                Quit this game
              </button>
            </p>
          </>
        )}
      </div>
    );
  }

  if (step === 'veto') {
    return (
      <div className="screen">
        <Logo />
        <button className="back" onClick={() => setStep('setup')}>
          ← Back
        </button>
        <h2>Strike a trivia category</h2>
        <p className="muted">
          One round is a trivia mix. Tap the category you are worst at: no questions will come from it.
        </p>
        <VetoPicker value={veto} onChange={setVeto} disabled={busy} />
        {err && <p className="error">{err}</p>}
        <button className="btn primary wide big sticky-cta" disabled={busy} onClick={start} data-sfx="off">
          {busy ? 'Building your game…' : veto ? `Strike ${catById(veto).name} & start` : 'Start without striking'}
        </button>
      </div>
    );
  }

  return (
    <div className="screen">
      <Logo />
      <button className="back" onClick={() => go('/solo')}>
        ← Back
      </button>
      <h2>🕹️ Arcade</h2>
      <p className="muted">
        {ARCADE_ROUNDS} rounds in random order: a <strong>Chrono order</strong>, a <strong>Border Hop</strong>, a{' '}
        <strong>trivia mix</strong> and one more <strong>geography</strong> game. Higher levels take you to trickier
        parts of the world.
      </p>
      <LevelPicker value={level} onChange={setLevel} best={best} />
      <button className="btn primary wide big sticky-cta" onClick={() => setStep('veto')}>
        Next →
      </button>
    </div>
  );
}
