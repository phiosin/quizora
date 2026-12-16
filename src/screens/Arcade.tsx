import { CatIcon, catIcon, Icon, levelIcon } from '../components/Icon';
import { useEffect, useRef, useState } from 'react';
import { ARCADE_ROUNDS, bestScores, FREE_RUN_KEY, loadRun, recordScore, saveRun, TRIVIA_CATS, type SoloRun } from '../lib/arcade';
import { catById, LEVEL_NAMES, LEVELS } from '../lib/categories';
import { t } from '../lib/i18n';
import { go } from '../lib/router';
import { sfx } from '../lib/sound';
import type { Level, RoundResult, RoundSpec } from '../lib/types';
import RoundPlayer from '../rounds/RoundPlayer';
import FinishScreen from '../components/FinishScreen';
import { addSoloScore } from '../lib/finish';
import { BossCard, BossProgress } from '../components/JourneyPath';
import JourneyPath from '../components/JourneyPath';
import { LAIRS } from '../components/lair/lairs';
import LairArcade from './LairArcade';
import { addRoundResult, addGameStars, allBeaten, bossReady, maxScore, buildJourneyArcade, currentLevel, loadJourney, pctOfMax, STAR_GOAL } from '../lib/journey';
import { Logo } from './Home';

export const LEVEL_BLURB: Record<Level, string> = {
  1: t('A gentle start'),
  2: t('A little harder'),
  3: t('For curious minds'),
  4: t('Getting tough'),
  5: t('For real experts'),
  6: t('Fast and fiendish'),
};

/** Pick one of the six levels. */
export function LevelPicker({
  value,
  onChange,
  best,
  locked,
}: {
  value: Level;
  onChange: (l: Level) => void;
  best?: Partial<Record<Level, number>>;
  /** Why a level can't be picked yet (journey), or undefined if it can. */
  locked?: (l: Level) => string | undefined;
}) {
  return (
    <div className="level-grid">
      {LEVELS.map((l) => {
        const lock = locked?.(l);
        return (
          <button
            key={l}
            type="button"
            disabled={!!lock}
            className={`level-tile l${l} ${l === value ? 'on' : ''} ${lock ? 'locked' : ''}`}
            onClick={() => onChange(l)}
          >
            <span className="level-icon"><Icon name={lock ? 'lock' : levelIcon(l)} size={30} /></span>
            <strong>{LEVEL_NAMES[l]}</strong>
            <small>{lock ?? LEVEL_BLURB[l]}</small>
            {!lock && best?.[l] !== undefined && <span className="level-best">{t('Best {n}', { n: best[l]! })}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Veto one trivia theme you don't want questions from: big colourful tiles, the vetoed one gets a red stamp. */
export function VetoPicker({ value, onChange, disabled }: { value: string | null; onChange: (id: string | null) => void; disabled?: boolean }) {
  return (
    <div className="tile-grid">
      <button type="button" disabled={disabled} className={`theme-tile no-veto ${value === null ? 'chosen' : 'dim'}`} onClick={() => onChange(null)}>
        <span className="theme-emoji"><Icon name="check" size={30} /></span>
        <span className="theme-name">{t('No veto')}</span>
        <span className="theme-sub">{t('Everything is fine')}</span>
      </button>
      {TRIVIA_CATS.map((c) => (
        <button
          key={c.id}
          type="button"
          disabled={disabled}
          style={{ '--c': c.color } as React.CSSProperties}
          className={`theme-tile ${value === c.id ? 'vetoed' : value ? 'dim' : ''}`}
          onClick={() => onChange(value === c.id ? null : c.id)}
        >
          <span className="theme-emoji"><CatIcon c={c} size={30} /></span>
          <span className="theme-name">{c.name}</span>
          {value === c.id && <span className="veto-stamp">{t('VETO')}</span>}
        </button>
      ))}
    </div>
  );
}

/** Pick the arcade's theme: mixed, or one topic that every game leans into. */
export function ThemePicker({ value, onChange }: { value: string | null; onChange: (theme: string | null) => void }) {
  return (
    <div className="tile-grid">
      <button type="button" className={`theme-tile mixed ${value === null ? 'on' : ''}`} onClick={() => onChange(null)}>
        <span className="theme-emoji"><Icon name="mixed" size={30} /></span>
        <span className="theme-name">{t('Mixed')}</span>
      </button>
      {TRIVIA_CATS.map((c) => (
        <button
          key={c.id}
          type="button"
          style={{ '--c': c.color } as React.CSSProperties}
          className={`theme-tile ${value === c.trivia ? 'on' : ''}`}
          onClick={() => onChange(c.trivia!)}
        >
          <span className="theme-emoji"><CatIcon c={c} size={30} /></span>
          <span className="theme-name">{c.name}</span>
        </button>
      ))}
    </div>
  );
}

const themeCat = (theme: string | null | undefined) => (theme ? TRIVIA_CATS.find((c) => c.trivia === theme) : undefined);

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
              <span className="cat-emoji"><CatIcon c={c} /></span>
              <div>
                <strong>{c.name}</strong>
                <small>
                  {t('Round {n}', { n: i + 1 })}
                  {'region' in r && r.region ? ` · ${t(r.region)}` : ''}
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

/** How this score compares with the most points the game could give. */
function MaxShare({ pct }: { pct: number }) {
  const [a, b = ''] = t('{pct} of the best possible score').split('{pct}');
  return (
    <div className="pct-best">
      <div className="pct-bar">
        <div style={{ width: `${pct}%` }} />
      </div>
      {a}
      <strong>{pct}%</strong>
      {b}
    </div>
  );
}

/** How this score compares with the personal best. */
function ScoreShare({ score, best }: { score: number; best?: number }) {
  if (!best) return null;
  const pct = Math.round((100 * score) / best);
  return (
    <div className="pct-best">
      <div className="pct-bar">
        <div style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      {(() => {
        const [a, b = ''] = t('{pct} of your best score').split('{pct}');
        return (
          <>
            {a}
            <strong>{pct}%</strong>
            {b}
          </>
        );
      })()}
    </div>
  );
}

/** The Adventure: lair levels play one round at a time on their trail; the others keep the classic 4-round game. */
export function Adventure() {
  const [j] = useState(loadJourney);
  return LAIRS[currentLevel(j)] && !allBeaten(j) ? <LairArcade /> : <ClassicArcade />;
}

/** The Arcade: just play. 4 random games from the whole pool, at a level you pick; no stars, no bosses. */
export default function Arcade() {
  return <ClassicArcade free />;
}

function ClassicArcade({ free = false }: { free?: boolean }) {
  const runKey = free ? FREE_RUN_KEY : undefined;
  const [run, setRun] = useState<SoloRun | null>(() => loadRun(runKey));
  const [freeLevel, setFreeLevel] = useState<Level>(() => loadJourney().best ?? 1);
  const [journey, setJourney] = useState(loadJourney);
  const [step, setStep] = useState<'setup' | 'sound' | 'theme' | 'veto' | 'hub'>(() => (run ? 'hub' : 'setup'));
  const [veto, setVeto] = useState<string | null>(null);
  const [theme, setTheme] = useState<string | null>(() => run?.theme ?? null);
  const [busy, setBusy] = useState(false);
  const [sound, setSound] = useState(false);
  const [err, setErr] = useState('');
  const [playing, setPlaying] = useState<number | null>(null);
  const [best, setBest] = useState(bestScores);
  const [newBest, setNewBest] = useState(false);
  const [finish, setFinish] = useState(false);

  useEffect(() => saveRun(run, runKey), [run, runKey]);

  /** Builds a game. `same`: the settings of the game just played (the "Next game" button). */
  const start = async (same?: { theme: string | null; veto: string | null; sound: boolean }) => {
    const theme_ = same ? same.theme : theme;
    const veto_ = same ? same.veto : veto;
    const sound_ = same ? same.sound : sound;
    setBusy(true);
    setErr('');
    try {
      const v = theme_ ? null : veto_;
      // One way to progress: the Arcade is always played at your Journey level
      const lv = free ? freeLevel : currentLevel(journey);
      const rounds = await buildJourneyArcade(lv, v ? [v] : [], theme_ ?? undefined, sound_);
      sfx.start();
      setRun({ level: lv, vetoed: v, theme: theme_ ?? undefined, sound: sound_, rounds, results: rounds.map(() => null), startedAt: Date.now() });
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

  // Finished: save the score once (the ref also guards against the effect running twice)
  const recordedAt = useRef(0);
  useEffect(() => {
    if (!run || run.recorded || recordedAt.current === run.startedAt || !run.results.every((x) => x?.status === 'done')) return;
    recordedAt.current = run.startedAt;
    const total = run.results.reduce((s, x) => s + (x?.score ?? 0), 0);
    const best_ = recordScore(run.level, total);
    setNewBest(best_);
    addSoloScore(run.level, total);
    const stars = free ? undefined : addGameStars(run.level, run.results);
    setJourney(loadJourney());
    setFinish(true);
    setBest(bestScores());
    setRun({ ...run, recorded: true, stars });
  }, [run]);

  if (run && playing !== null) {
    return (
      <RoundPlayer
        key={`${run.startedAt}-${playing}`}
        spec={run.rounds[playing]}
        title={t('Arcade · Round {n} of {total}', { n: playing + 1, total: run.rounds.length })}
        onStart={() => setResult(playing, { status: 'started', score: 0, correct: 0, total: 0, errors: 0, timeUsed: 0 })}
        onEnd={(r) => {
          setResult(playing, r);
          if (r.status === 'done' && !free) addRoundResult(run.level, r);
        }}
        onContinue={() => setPlaying(null)}
        onBack={() => setPlaying(null)}
      />
    );
  }

  if (step === 'hub' && run) {
    const next = run.results.findIndex((r) => !r);
    const done = next === -1;
    const total = run.results.reduce((s, x) => s + (x?.score ?? 0), 0);
    const again = () => {
      setFinish(false);
      setRun(null);
      setVeto(null);
      setStep('setup');
    };
    // Straight into the next game with the same theme, veto and sound
    const nextGame = () => {
      setFinish(false);
      void start({ theme: run.theme ?? null, veto: run.vetoed, sound: !!run.sound });
    };
    if (done && finish)
      return (
        <FinishScreen
          title={`${t('Arcade')} · ${LEVEL_NAMES[run.level]}`}
          rows={run.rounds.map((r, i) => {
            const c = catById(r.category);
            const where = 'region' in r && r.region ? ` · ${t(r.region)}` : '';
            return { icon: catIcon(c), name: c.name, sub: t('Round {n}', { n: i + 1 }) + where, result: run.results[i], stars: run.stars?.[i], max: maxScore(r) };
          })}
          total={total}
          rankLevel={run.level}
          levelName={LEVEL_NAMES[run.level]}
          counted
          solo
          newBest={newBest}
          pct={pctOfMax(total, run.rounds)}
          againLabel={busy ? t('Building your game…') : t('▶ Next game')}
          onAgain={nextGame}
          onClose={() => setFinish(false)}
        >
          {!free && <JourneyGain run={run} ready={bossReady(journey) && run.level === currentLevel(journey)} />}
        </FinishScreen>
      );
    return (
      <div className="screen">
        <Logo />
        <button className="back" onClick={() => go('/solo')}>
          {t('← Back')}
        </button>
        <div className="card center">
          <div className="muted">
            {t('Arcade')} · {LEVEL_NAMES[run.level]}
            {themeCat(run.theme) && ` · ${themeCat(run.theme)!.name}`}
          </div>
          <div className="big-score">{total}</div>
          <div className="muted small">
            {done ? t('Final score') : t('points after {n} of {total} rounds', { n: run.results.filter(Boolean).length, total: run.rounds.length })}
            {best[run.level] !== undefined && !newBest && ` · ${t('best {n}', { n: best[run.level]! })}`}
          </div>
          {done && newBest && <div className="new-best">{t('🏆 New personal best!')}</div>}
          {run.vetoed && <div className="muted small">{t('Veto: no {topic} questions', { topic: catById(run.vetoed).name })}</div>}
          {done && <MaxShare pct={pctOfMax(total, run.rounds)} />}
          {done && <ScoreShare score={total} best={best[run.level]} />}
        </div>
        {done && run.stars && !allBeaten(journey) && (
          <>
            <div className="card">
              <BossProgress j={journey} level={run.level} gained={0} />
            </div>
            {bossReady(journey) && run.level === currentLevel(journey) && <BossCard level={run.level} onChallenge={() => go('/boss')} />}
          </>
        )}
        <RoundList rounds={run.rounds} results={run.results} next={next} onPlay={setPlaying} />
        {done ? (
          <div className="row-gap">
            <button className="btn primary wide big" disabled={busy} data-sfx="off" onClick={nextGame}>
              {busy ? t('Building your game…') : t('▶ Next game')}
            </button>
            <button className="link center" onClick={() => setFinish(true)}>
              {t('🏁 Show the summary')}
            </button>
          </div>
        ) : (
          <>
            <button className="btn primary wide big sticky-cta" data-sfx="off" onClick={() => setPlaying(next)}>
              {t('▶ Play round {n}', { n: next + 1 })}
            </button>
            <p className="center small">
              <button
                className="link"
                onClick={() => {
                  if (confirm(t('Quit this arcade game? Its score is lost.'))) {
                    setRun(null);
                    setStep('setup');
                  }
                }}
              >
                {t('Quit this game')}
              </button>
            </p>
          </>
        )}
      </div>
    );
  }

  if (step === 'sound') {
    // No theme or veto in the Arcade (those are for duels): straight into the game
    const answer = (ok: boolean) => {
      setSound(ok);
      void start({ theme: null, veto: null, sound: ok });
    };
    return (
      <div className="screen">
        <Logo />
        <button className="back" onClick={() => setStep('setup')}>
          {t('← Back')}
        </button>
        <div className="card center sound-ask">
          <div className="sound-ask-emoji"><Icon name="music" size={56} /></div>
          <h2>{t('Can you play sound right now?')}</h2>
          <p className="muted">{t('Some rounds play a few seconds of music. On a train without headphones? Say no and you get no music rounds.')}</p>
          <button className="btn primary wide big" onClick={() => answer(true)}>
            {t('🔊 Yes, sound is fine')}
          </button>
          <button className="btn ghost wide" onClick={() => answer(false)}>
            {t('🔇 No, keep it quiet')}
          </button>
        </div>
      </div>
    );
  }

  if (step === 'theme') {
    return (
      <div className="screen">
        <Logo />
        <button className="back" onClick={() => setStep('sound')}>
          {t('← Back')}
        </button>
        <h2>{t('Pick a theme')}</h2>
        <p className="muted">{t('With a theme, the trivia, the timeline and the Border Hop missions are all about it. Mixed has a bit of everything.')}</p>
        <ThemePicker value={theme} onChange={setTheme} />
        {err && <p className="error">{err}</p>}
        <button
          className="btn primary wide big sticky-cta"
          disabled={busy}
          data-sfx="off"
          onClick={() => (theme ? void start() : setStep('veto'))}
        >
          {busy
            ? t('Building your game…')
            : theme
              ? t('▶ Start: {theme}', { theme: themeCat(theme)!.name })
              : t('Next →')}
        </button>
      </div>
    );
  }

  if (step === 'veto') {
    return (
      <div className="screen">
        <Logo />
        <button className="back" onClick={() => setStep('theme')}>
          {t('← Back')}
        </button>
        <h2>{t('🚫 Veto')}</h2>
        <p className="muted">{t('One round is a trivia mix. Tap the topic you are worst at: no questions will come from it.')}</p>
        <VetoPicker value={veto} onChange={setVeto} disabled={busy} />
        {err && <p className="error">{err}</p>}
        <button className="btn primary wide big sticky-cta" disabled={busy} onClick={() => void start()} data-sfx="off">
          {busy ? t('Building your game…') : veto ? t('Veto {topic} & start', { topic: catById(veto).name }) : t('Start without a veto')}
        </button>
      </div>
    );
  }

  if (free)
    return (
      <div className="screen">
        <Logo />
        <button className="back" onClick={() => go('/solo')}>
          {t('← Back')}
        </button>
        <h2>{t('🕹️ Arcade')}</h2>
        <p className="muted">{t('{n} random games from the whole pool. Just play and beat your best score!', { n: ARCADE_ROUNDS })}</p>
        <LevelPicker value={freeLevel} onChange={setFreeLevel} best={best} />
        <button className="btn primary wide big sticky-cta" onClick={() => setStep('sound')}>
          {t('Next →')}
        </button>
      </div>
    );

  const level = currentLevel(journey);
  return (
    <div className="screen">
      <Logo />
      <button className="back" onClick={() => go('/solo')}>
        {t('← Back')}
      </button>
      <h2>{t('Adventure')}</h2>
      <p className="muted">
        {t('{n} rounds from the games you’ve unlocked. Good rounds earn stars: collect {goal} to summon the boss.', { n: ARCADE_ROUNDS, goal: STAR_GOAL })}
      </p>
      <JourneyPath j={journey} />
      <div className={`card arcade-level l${level}`}>
        <span className="level-icon"><Icon name={levelIcon(level)} size={34} /></span>
        <div>
          <strong>{t('You play at {level}', { level: LEVEL_NAMES[level] })}</strong>
          <small>
            {LEVEL_BLURB[level]}
            {best[level] !== undefined && ` · ${t('best {n}', { n: best[level]! })}`}
          </small>
          <small>{t('Beat the boss to move up a level.')}</small>
        </div>
      </div>
      <button className="btn primary wide big sticky-cta" onClick={() => setStep('sound')}>
        {t('Next →')}
      </button>
    </div>
  );
}

/** Under the finish screen's total: the stars this game earned, and the boss if it's been summoned. */
function JourneyGain({ run, ready }: { run: SoloRun; ready: boolean }) {
  const gained = (run.stars ?? []).reduce((s, x) => s + x, 0);
  const j = loadJourney();
  if (!run.stars || allBeaten(j)) return null;
  return (
    <>
      <div className="journey-gain">{gained > 0 ? t('+{n} ⭐ for your Journey', { n: gained }) : t('No stars this time. Next game!')}</div>
      <BossProgress j={j} level={run.level} gained={gained} />
      {ready && <BossCard level={run.level} onChallenge={() => go('/boss')} />}
    </>
  );
}
