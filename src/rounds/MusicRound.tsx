import { useEffect, useRef, useState } from 'react';
import { useKept } from '../lib/resume';
import { t } from '../lib/i18n';
import { clipAsk, clipLabel, freshPreview, type MusicClip } from '../lib/music';
import { sfx } from '../lib/sound';
import type { RoundResult, RoundSpec } from '../lib/types';
import { useCountdown } from '../lib/useCountdown';

type Spec = Extract<RoundSpec, { type: 'music' }>;

interface Props {
  spec: Spec;
  clips: Map<string, MusicClip>;
  onEnd: (r: RoundResult) => void;
  onContinue: () => void;
}

/** Hear a few seconds, pick the song / film / series / game. 50 points + up to 50 for speed. */
import PowerBar from '../components/PowerBar';
import { usePowers, type PowerUp } from '../lib/powerups';

export default function MusicRound({ spec, clips, onEnd, onContinue }: Props) {
  const { kit, can } = usePowers(spec);
  const [qs, setQs] = useState(spec.questions);
  const [hidden, setHidden] = useState<number[]>([]);
  const [struck, setStruck] = useState<number[]>([]);
  const [swapN, setSwapN] = useState(0);
  const [saved, setSaved] = useState(false);
  // Kept on the phone in duels, so a reload picks up where it was
  const [answers, setAnswers] = useKept<boolean[]>('answers', []);
  const [picked, setPicked] = useKept<number | null>('picked', null);
  const [score, setScore] = useKept('score', 0);
  const [timeUsed, setTimeUsed] = useKept('timeUsed', 0);
  const [i, setI] = useState(Math.min(picked !== null ? answers.length - 1 : answers.length, qs.length - 1));
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false); // the clip has begun, so the clock runs
  const [failed, setFailed] = useState(false);
  const [result, setResult] = useState<RoundResult | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const stopAt = useRef<number>(0);
  const q = qs[i];
  const clip = clips.get(q.clip)!;

  // Load and play this question's clip; only `snippet` seconds are heard
  useEffect(() => {
    let alive = true;
    setStarted(false);
    setFailed(false);
    const a = new Audio();
    audio.current = a;
    a.preload = 'auto';
    const play = () => {
      a.currentTime = 0;
      a.play().catch(() => setPlaying(false));
    };
    a.onplaying = () => {
      if (!alive) return;
      setPlaying(true);
      setStarted(true);
      window.clearTimeout(stopAt.current);
      stopAt.current = window.setTimeout(() => {
        a.pause();
        setPlaying(false);
      }, spec.snippet * 1000);
    };
    a.onpause = () => alive && setPlaying(false);
    let retried = false;
    a.onerror = async () => {
      // The stored link may be stale: ask Apple for the current one, once
      if (!retried) {
        retried = true;
        const url = await freshPreview(clip.track);
        if (alive && url) {
          a.src = url;
          play();
          return;
        }
      }
      if (alive) setFailed(true);
    };
    a.src = clip.preview;
    play();
    return () => {
      alive = false;
      window.clearTimeout(stopAt.current);
      a.pause();
      a.src = '';
    };
  }, [i, clip, spec.snippet]);

  const replay = () => {
    const a = audio.current;
    if (!a) return;
    a.currentTime = 0;
    a.play().catch(() => undefined);
  };

  const answer = (choice: number, leftNow: number) => {
    if (picked !== null || result) return;
    if (choice !== q.answer && choice !== -1 && kit && can.includes('second')) {
      kit.use('second');
      sfx.heart();
      setStruck([...struck, choice]);
      setSaved(true);
      return;
    }
    setSaved(false);
    setPicked(choice);
    const ok = choice === q.answer;
    if (ok) sfx.correct();
    else sfx.wrong();
    const gained = ok ? 50 + Math.round((50 * leftNow) / spec.perQuestion) : 0;
    setScore(score + gained);
    setAnswers([...answers, ok]);
    setTimeUsed(timeUsed + (spec.perQuestion - leftNow));
  };

  const next = () => {
    audio.current?.pause();
    if (i + 1 < qs.length) {
      setI(i + 1);
      setPicked(null);
      setHidden([]);
      setStruck([]);
      return;
    }
    const r: RoundResult = {
      status: 'done',
      score,
      correct: answers.filter(Boolean).length,
      total: qs.length,
      errors: answers.filter((a) => !a).length,
      timeUsed: Math.round(timeUsed),
    };
    setResult(r);
    sfx.finish();
    onEnd(r);
  };

  // The clock starts once the music does (or right away if the clip can't play)
  const left = useCountdown(spec.perQuestion, picked === null && !result && (started || failed), () => answer(-1, 0), i * 10 + swapN);

  const applyPower = (p: PowerUp) => {
    if (!kit || picked !== null) return;
    if (p === 'fifty') {
      const wrong = q.opts.map((_, k) => k).filter((k) => k !== q.answer && !struck.includes(k) && !hidden.includes(k));
      setHidden([...hidden, ...wrong.sort(() => Math.random() - 0.5).slice(0, 2)]);
    } else if (p === 'swap') {
      const s = kit.spare;
      const nq = s?.type === 'music' ? s.questions.find((x) => clips.has(x.clip) && !qs.some((y) => y.clip === x.clip)) : undefined;
      if (!nq) return;
      setQs(qs.map((x, k) => (k === i ? nq : x)));
      setHidden([]);
      setStruck([]);
      setSwapN((n) => n + 1);
    }
    kit.use(p);
    sfx.toggle();
  };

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
    <div className="round choice music">
      <div className="round-bar">
        <span className="pill">{t('Question {n}/{total}', { n: i + 1, total: qs.length })}</span>
        <span className="pill">{t('{n} pts', { n: score })}</span>
      </div>
      <div className="qbar">
        <div className="qbar-fill" style={{ width: `${(left / spec.perQuestion) * 100}%` }} />
      </div>

      <div className="music-stage">
        {picked === null ? (
          <button className={`music-disc ${playing ? 'on' : ''}`} onClick={replay} aria-label={t('Play again')}>
            <span className="eq">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
          </button>
        ) : (
          <a className="music-cover" href={clip.link} target="_blank" rel="noreferrer">
            <img src={clip.art.replace('100x100', '300x300')} alt="" />
          </a>
        )}
        <div className="muted small">
          {failed
            ? t('This clip won’t play here. Guess anyway!')
            : picked === null
              ? playing
                ? t('Listen…')
                : started
                  ? t('Tap to hear it again')
                  : t('Tap to play')
              : ''}
        </div>
      </div>

      {picked === null && <PowerBar can={can} onUse={applyPower} />}
      {saved && picked === null && <div className="feedback center power-saved"><span className="pu-icon">♥</span> {t('Second chance! That one doesn’t count. Try again.')}</div>}
      <div className="question">{clipAsk(clip)}</div>
      <div className="options">
        {q.opts.map((id, k) => {
          let cls = 'option';
          if (picked !== null) {
            if (k === q.answer) cls += ' right';
            else if (k === picked) cls += ' wrong';
            else cls += ' dim';
          } else if (struck.includes(k)) cls += ' wrong struck';
          else if (hidden.includes(k)) cls += ' vanished';
          const o = clips.get(id);
          return (
            <button key={k} className={cls} data-sfx="off" disabled={picked === null && (struck.includes(k) || hidden.includes(k))} onClick={() => answer(k, left)}>
              {o ? clipLabel(o) : '?'}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <>
          {picked === -1 && <div className="feedback bad center">{t("⏰ Time's up!")}</div>}
          <button className="btn primary wide" onClick={next}>
            {i + 1 >= qs.length ? t('See results') : t('Next →')}
          </button>
          <a className="music-credit" href={clip.link} target="_blank" rel="noreferrer">
            {t('Preview courtesy of Apple Music · listen to the full track')}
          </a>
        </>
      )}
    </div>
  );
}
