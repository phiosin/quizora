import ReviewBar from '../components/ReviewBar';
import { ReviewCtx, roundItem } from '../lib/review';
import { useEffect, useState } from 'react';
import { gameOfCategory, loadJourney, unlockedGames, unlockLevel } from '../lib/journey';
import { CATEGORIES, CATEGORY_GROUPS, LEVEL_NAMES, LEVELS } from '../lib/categories';
import { generateRound } from '../lib/generate';
import { t } from '../lib/i18n';
import { go } from '../lib/router';
import type { Level, RoundSpec } from '../lib/types';
import RoundPlayer from '../rounds/RoundPlayer';
import { Logo } from './Home';
import { CategoryChip } from './NewMatch';

/** Everything pickable, plus the themed timelines and the quiz mix (hidden from duel offers). */
const PRACTICE = CATEGORIES.filter((c) => !c.hidden || (c.kind === 'chrono' && !!c.chrono) || c.id === 'tr-mix' || c.kind === 'cascade' || c.kind === 'music' || c.kind === 'odd');


const GROUPS = CATEGORY_GROUPS;

/** Practice, or with review: after each question (or round) a keep/remove vote with an optional note. */
export default function Practice({ review = false }: { review?: boolean }) {
  const [after, setAfter] = useState<RoundSpec | null>(null);
  const [level, setLevel] = useState<Level>(1);
  const [mode, setMode] = useState<'random' | 'map-type' | 'map-locate'>('random');
  const [spec, setSpec] = useState<RoundSpec | null>(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [run, setRun] = useState(0);

  const [open] = useState(() => new Set(unlockedGames(loadJourney())));
  const start = async (catId: string, lvl: Level = level) => {
    setBusy(catId);
    setErr('');
    try {
      setSpec(await generateRound(catId, lvl, mode === 'random' ? undefined : mode));
      setRun((r) => r + 1);
    } catch (e) {
      setErr(String((e as Error).message));
    }
    setBusy('');
  };

  // "Try it" after a boss unlocked a game: start that game right away
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('quizora:try');
      if (!raw) return;
      sessionStorage.removeItem('quizora:try');
      const { category, level: l } = JSON.parse(raw) as { category: string; level: Level };
      setLevel(l);
      void start(category, l);
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const gameOf = (catId: string) => {
    const c = CATEGORIES.find((x) => x.id === catId);
    return (c && gameOfCategory(c)) ?? c?.kind ?? catId;
  };
  if (after)
    return (
      <div className="screen">
        <Logo />
        <h2>{t('Review')}</h2>
        <div className="card">
          <p>{t('Keep this set of questions in the game, or take it out?')}</p>
          <ReviewBar
            game={gameOf(after.category)}
            category={after.category}
            item={roundItem(after)}
            question={after}
            last
            onDone={() => {
              setAfter(null);
              setSpec(null);
            }}
          />
        </div>
      </div>
    );
  if (spec)
    return (
      <ReviewCtx.Provider value={review ? { game: gameOf(spec.category), category: spec.category } : null}>
        <RoundPlayer
          key={run}
          spec={spec}
          title={review ? t('Review') : t('Practice')}
          onEnd={() => {}}
          onContinue={() => (review && spec.type !== 'choice' ? setAfter(spec) : setSpec(null))}
          onBack={() => setSpec(null)}
        />
      </ReviewCtx.Provider>
    );

  return (
    <div className="screen">
      <Logo />
      <button className="back" onClick={() => go('/')}>
        {t('← Back')}
      </button>
      <h2>{review ? t('Review') : t('Practice')}</h2>
      {review && <p className="muted">{t('Play any game. After each question, keep it or take it out, and add a note if something looks wrong.')}</p>}
      <div className="card">
        <h3>{t('Difficulty')}</h3>
        <div className="seg">
          {LEVELS.map((l) => (
            <button key={l} className={l === level ? 'on' : ''} onClick={() => setLevel(l)}>
              {LEVEL_NAMES[l]}
            </button>
          ))}
        </div>
        <h3>{t('Map mode')}</h3>
        <div className="seg">
          {(
            [
              ['random', t('Mixed')],
              ['map-type', t('Name the red ones')],
              ['map-locate', t('Find on map')],
            ] as const
          ).map(([v, label]) => (
            <button key={v} className={v === mode ? 'on' : ''} onClick={() => setMode(v)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {err && <p className="error">{err}</p>}
      {GROUPS.map((gr) => (
        <div key={gr.kind}>
          <h3 className="section-title">{gr.title}</h3>
          <div className="cat-grid">
            {PRACTICE.filter((c) => c.kind === gr.kind).map((c) => {
              const g = gameOfCategory(c);
              if (g && !open.has(g))
                return <CategoryChip key={c.id} id={c.id} locked note={t('🔒 Unlocks at {level}', { level: LEVEL_NAMES[unlockLevel(g)] })} />;
              return <CategoryChip key={c.id} id={c.id} onClick={() => start(c.id)} note={busy === c.id ? t('loading…') : undefined} />;
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
