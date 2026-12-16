import { useEffect, useRef, useState } from 'react';
import { catById } from '../lib/categories';
import { loadRun, recordScore, saveRun, type SoloRun } from '../lib/arcade';
import { addSoloScore } from '../lib/finish';
import { t } from '../lib/i18n';
import {
  addGameStars,
  addRoundResult,
  buildJourneyArcade,
  currentLevel,
  loadJourney,
  maxScore,
  recordBonus,
  BONUS_PCT,
  STEPS,
  stepsAt,
} from '../lib/journey';
import { go } from '../lib/router';
import { sfx } from '../lib/sound';
import type { RoundResult } from '../lib/types';
import RoundPlayer from '../rounds/RoundPlayer';
import LairScreen, { type Hop } from '../components/lair/LairPanel';
import { Icon } from '../components/Icon';

/**
 * The Arcade at a lair level: one round at a time. Lair → Ready → round → its result → back to the lair, where
 * the climber hops one stop. After four rounds: the boss's door (and maybe a bonus round). No theme, no veto here:
 * those are for duels.
 */
export default function LairArcade() {
  const [journey, setJourney] = useState(loadJourney);
  const level = currentLevel(journey);
  const [run, setRun] = useState<SoloRun | null>(() => {
    const r = loadRun();
    return r && r.level === level ? r : null;
  });
  const [playing, setPlaying] = useState<number | null>(null);
  const [hop, setHop] = useState<Hop | null>(null);
  const [busy, setBusy] = useState(false);
  const [askSound, setAskSound] = useState<null | 'trail' | 'bonus'>(null);
  const [err, setErr] = useState('');
  useEffect(() => saveRun(run), [run]);

  const next = run ? run.results.findIndex((r) => !r || r.status !== 'done') : -1;
  const steps = stepsAt(journey, level);

  /** Builds this trail's rounds (as many as stops are left), or one bonus round. */
  const build = async (sound: boolean, bonus: boolean) => {
    setBusy(true);
    setErr('');
    try {
      const all = await buildJourneyArcade(level, [], undefined, sound);
      const rounds = bonus ? all.slice(0, 1) : all.slice(0, Math.max(1, STEPS - steps));
      const r: SoloRun = { level, vetoed: null, sound, rounds, results: rounds.map(() => null), startedAt: Date.now(), bonus };
      setRun(r);
      sfx.start();
      setPlaying(0);
    } catch (e) {
      setErr(String((e as Error).message));
    }
    setBusy(false);
  };

  // A finished trail (not the bonus round): its total goes to the personal bests, once
  const recorded = useRef(0);
  useEffect(() => {
    if (!run || run.bonus || run.recorded || recorded.current === run.startedAt || !run.results.every((x) => x?.status === 'done')) return;
    recorded.current = run.startedAt;
    const total = run.results.reduce((s, x) => s + (x?.score ?? 0), 0);
    recordScore(run.level, total);
    addSoloScore(run.level, total);
    addGameStars(run.level, run.results);
    setRun({ ...run, recorded: true });
  }, [run]);

  if (run && playing !== null) {
    const i = playing;
    return (
      <RoundPlayer
        key={`${run.startedAt}-${i}`}
        spec={run.rounds[i]}
        title={run.bonus ? t('Bonus round') : t('Round {n} of {total}', { n: Math.min(STEPS, steps + 1), total: STEPS })}
        onStart={() =>
          setRun((cur) => {
            if (!cur) return cur;
            const results = [...cur.results];
            results[i] = { status: 'started', score: 0, correct: 0, total: 0, errors: 0, timeUsed: 0 };
            return { ...cur, results };
          })
        }
        onEnd={(r: RoundResult) => {
          const from = stepsAt(loadJourney(), level);
          const gain = r.status === 'done' ? addRoundResult(level, r, !!run.bonus) : { stars: 0 };
          let bonusPct: number | undefined;
          if (run.bonus) {
            bonusPct = Math.round((100 * r.score) / Math.max(1, maxScore(run.rounds[i])));
            recordBonus(bonusPct >= BONUS_PCT);
          }
          setHop({ from, stars: gain.stars, bonusPct });
          setRun((cur) => {
            if (!cur) return cur;
            const results = [...cur.results];
            results[i] = r;
            return { ...cur, results };
          });
        }}
        onContinue={() => {
          setJourney(loadJourney());
          setPlaying(null);
        }}
        onBack={() => {
          setJourney(loadJourney());
          setPlaying(null);
        }}
      />
    );
  }

  if (askSound) {
    const answer = (ok: boolean) => {
      const bonus = askSound === 'bonus';
      setAskSound(null);
      void build(ok, bonus);
    };
    return (
      <div className="screen screen-fade">
        <div className="card center sound-ask">
          <div className="sound-ask-emoji">
            <Icon name="music" size={56} />
          </div>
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

  const upcoming = run && !run.bonus && next >= 0 ? catById(run.rounds[next].category).name : undefined;
  return (
    <>
      <LairScreen
        key={`${steps}-${journey.hearts}-${run?.startedAt ?? 0}-${hop ? 'h' : ''}`}
        j={journey}
        hop={hop}
        nextGame={upcoming}
        busy={busy}
        onReady={() => {
          setHop(null);
          if (run && !run.bonus && next >= 0) setPlaying(next);
          else setAskSound('trail');
        }}
        onBonus={() => {
          setHop(null);
          setAskSound('bonus');
        }}
        onBack={() => go('/solo')}
      />
      {err && <p className="error center">{err}</p>}
    </>
  );
}
