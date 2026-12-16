import { theyAre, useLiveRound } from '../lib/live';
import ReviewBar from '../components/ReviewBar';
import { choiceItem, useReview } from '../lib/review';
import type { ImgOpt } from '../lib/images';
import { CatIcon, Icon } from '../components/Icon';
import { sfx } from '../lib/sound';
import { t } from '../lib/i18n';
import { useEffect, useRef, useState } from 'react';
import { useKept } from '../lib/resume';
import { CATEGORIES } from '../lib/categories';
import type { RoundResult, RoundSpec } from '../lib/types';
import { useCountdown } from '../lib/useCountdown';
import PowerBar from '../components/PowerBar';
import { usePowers, type PowerUp } from '../lib/powerups';

interface Props {
  spec: Extract<RoundSpec, { type: 'choice' }>;
  onEnd: (r: RoundResult) => void;
  onContinue: () => void;
}

/** Look of a trivia theme (emoji, name, colour). */
const themeOf = (th?: string) => CATEGORIES.find((c) => c.kind === 'trivia' && c.trivia === th && !c.hidden);

/** How long the card takes to turn away (matches .segue-card.leaving). */
const SEGUE_OUT_MS = 560;

/** Between two theme blocks: the last block's result, then a flip to the next theme. */
interface Segue {
  prev?: { th: string; ok: number; n: number };
  next: string;
  flipped: boolean;
  /** Turning away before it disappears. */
  leaving?: boolean;
}

function SegueCard({ s, count, onSkip }: { s: Segue; count: number; onSkip: () => void }) {
  const prev = s.prev && themeOf(s.prev.th);
  const next = themeOf(s.next);
  return (
    <div className={`segue ${s.leaving ? 'leaving' : ''}`} onClick={onSkip}>
      <div className={`segue-card ${s.flipped ? 'flipped' : ''} ${s.prev ? '' : 'intro'} ${s.leaving ? 'leaving' : ''}`}>
        <div className="segue-face front" style={{ '--tc': prev?.color } as React.CSSProperties}>
          {prev && s.prev && (
            <>
              <div className="segue-emoji"><CatIcon c={prev} size={56} /></div>
              <div className="segue-name">{prev.name}</div>
              <div className="segue-score">
                {t('{ok} of {n} right', { ok: s.prev.ok, n: s.prev.n })}
              </div>
              <div className="dots">
                {Array.from({ length: s.prev.n }, (_, k) => (
                  <span key={k} className={k < s.prev!.ok ? 'dot-ok' : 'dot-bad'}>
                    {k < s.prev!.ok ? '✓' : '✗'}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="segue-face back" style={{ '--tc': next?.color } as React.CSSProperties}>
          <div className="segue-up">{t('Up next')}</div>
          <div className="segue-emoji">{next && <CatIcon c={next} size={56} />}</div>
          <div className="segue-name">{next?.name}</div>
          <div className="segue-score">{t(count === 1 ? '{n} question' : '{n} questions', { n: count })}</div>
        </div>
      </div>
    </div>
  );
}

/** Multiple choice: 50 points per right answer + up to 50 for speed. */
export default function ChoiceRound({ spec, onEnd, onContinue }: Props) {
  const review = useReview();
  // Boss fights: power-ups (Swap can replace a question, 50:50 hides two options, Second chance forgives one miss)
  const { kit, can } = usePowers(spec);
  const [qs, setQs] = useState(spec.questions);
  const [hidden, setHidden] = useState<number[]>([]);
  const [struck, setStruck] = useState<number[]>([]);
  const [swapN, setSwapN] = useState(0);
  const [saved, setSaved] = useState(false);
  // Kept on the phone in duels, so a reload picks up at the next question
  const [answers, setAnswers] = useKept<boolean[]>('answers', []);
  const [score, setScore] = useKept('score', 0);
  const [timeUsed, setTimeUsed] = useKept('timeUsed', 0);
  const [i, setI] = useState(answers.length);
  const [picked, setPicked] = useState<number | null>(null);
  // Live duel: report each answer, and move on together once the other player has answered too
  const liveCtx = useLiveRound();
  const live = liveCtx && !spec.mode ? liveCtx : null;
  const livePicks = useRef<number[]>([]);
  const [waitGo, setWaitGo] = useState<(() => void) | null>(null);
  const theirs = live?.them && live.them.round === live.round && live.them.phase === 'playing' ? live.them.answered : -1;
  const lastTheirs = useRef(theirs);
  useEffect(() => {
    if (theirs > lastTheirs.current && theirs > 0) sfx.theyAnswered();
    lastTheirs.current = theirs;
  }, [theirs]);
  useEffect(() => {
    if (waitGo && (!live || theyAre(live.them, live.round, i))) {
      const go = waitGo;
      setWaitGo(null);
      go();
    }
  }, [waitGo, live, i]);
  const [result, setResult] = useState<RoundResult | null>(null);
  const q = qs[Math.min(i, qs.length - 1)];
  // Mixed trivia comes in theme blocks, each introduced with a little card
  const mode = spec.mode;
  const blocks = !mode && qs.length > 1 && !!q.th && qs.some((x) => x.th !== qs[0].th);
  const streak = answers.length;
  const blockLen = (from: number) => {
    let n = 0;
    while (from + n < qs.length && qs[from + n].th === qs[from].th) n++;
    return n;
  };
  // Questions with an explanation wait for "Next" so it can be read
  const [proceed, setProceed] = useState<(() => void) | null>(null);
  const [segue, setSegue] = useState<Segue | null>(blocks ? { next: q.th!, flipped: true } : null);
  useEffect(() => {
    if (!segue) return;
    if (!segue.flipped) {
      const a = setTimeout(() => setSegue((s) => s && { ...s, flipped: true }), 1000);
      return () => clearTimeout(a);
    }
    if (segue.leaving) {
      const c = setTimeout(() => setSegue(null), SEGUE_OUT_MS);
      return () => clearTimeout(c);
    }
    const b = setTimeout(() => setSegue((s) => s && { ...s, leaving: true }), segue.prev ? 1000 : 1200);
    return () => clearTimeout(b);
  }, [segue]);
  const theme = blocks ? themeOf(q.th) : undefined;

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
    // Right answers in a row climb in pitch
    let run = 0;
    for (let k = answers.length - 1; k >= 0 && answers[k]; k--) run++;
    if (ok) (run >= 2 ? sfx.streak(run + 1) : sfx.correct());
    else if (choice === -1) sfx.timeUp();
    else sfx.wrong();
    // Sudden death: every answer in a row is worth a bit more. Blitz: flat points, speed is the volume.
    const gained = !ok ? 0 : mode === 'sudden' ? 100 + 10 * streak : mode === 'blitz' ? 100 : 50 + Math.round((50 * leftNow) / spec.perQuestion);
    const newScore = score + gained;
    const newAnswers = [...answers, ok];
    const used = timeUsed + (spec.perQuestion - leftNow);
    setScore(newScore);
    setAnswers(newAnswers);
    setTimeUsed(used);
    const go0 = () => {
      setProceed(null);
      if (i + 1 >= qs.length || (mode === 'sudden' && !ok) || (mode === 'blitz' && blitzOver.current)) {
        finish(newScore, newAnswers, used);
      } else {
        if (blocks && qs[i + 1].th !== q.th) {
          let start = i;
          while (start > 0 && qs[start - 1].th === q.th) start--;
          const mine = newAnswers.slice(start, i + 1);
          setSegue({ prev: { th: q.th!, ok: mine.filter(Boolean).length, n: mine.length }, next: qs[i + 1].th!, flipped: false });
        }
        setI(i + 1);
        setPicked(null);
        setHidden([]);
        setStruck([]);
      }
    };
    livePicks.current = [...livePicks.current.slice(0, i), choice];
    live?.report(i + 1, livePicks.current, newScore);
    const go = live ? () => setWaitGo(() => go0) : go0;
    if (review || (q.why && !mode)) setProceed(() => go);
    else setTimeout(go, mode === 'blitz' ? (ok ? 300 : 800) : mode === 'sudden' && !ok ? 1800 : ok ? 700 : 1400);
  };

  const finish = (sc: number, ans: boolean[], used: number) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const r: RoundResult = {
      status: 'done',
      score: sc,
      correct: ans.filter(Boolean).length,
      total: spec.target ?? qs.length,
      errors: ans.filter((a) => !a).length,
      timeUsed: Math.round(used),
      per: ans,
    };
    setResult(r);
    sfx.finish();
    onEnd(r);
  };
  const doneRef = useRef(false);
  // Blitz: one clock for the whole round
  const blitzOver = useRef(false);
  const blitzLeft = useCountdown(
    spec.blitzTime ?? 60,
    mode === 'blitz' && !result,
    () => {
      blitzOver.current = true;
      if (picked === null) finish(score, answers, timeUsed);
    },
    0,
    'blitz',
  );
  // Picked up after a reload with nothing left to answer: wrap up
  useEffect(() => {
    if (answers.length >= qs.length || (mode === 'sudden' && answers.length > 0 && !answers[answers.length - 1])) finish(score, answers, timeUsed);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const left = useCountdown(spec.perQuestion, mode !== 'blitz' && picked === null && !result && !segue, () => answer(-1, 0), i * 10 + swapN);

  const applyPower = (p: PowerUp) => {
    if (!kit || picked !== null) return;
    if (p === 'fifty') {
      const wrong = q.options.map((_, k) => k).filter((k) => k !== q.answer && !struck.includes(k) && !hidden.includes(k));
      setHidden([...hidden, ...wrong.sort(() => Math.random() - 0.5).slice(0, 2)]);
    } else if (p === 'swap') {
      const s = kit.spare;
      const nq = s?.type === 'choice' ? s.questions.find((x) => !qs.some((y) => y.text === x.text)) : undefined;
      if (!nq) return;
      setQs(qs.map((x, k) => (k === i ? { ...nq, th: q.th } : x)));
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
          <p>
            {mode === 'sudden'
              ? t('💀 A streak of {n} right answers', { n: result.correct })
              : mode === 'blitz'
                ? t('⚡ {n} right answers in {s} seconds', { n: result.correct, s: spec.blitzTime ?? 60 })
                : t('{correct} of {total} right', { correct: result.correct, total: result.total })}
          </p>
          <button className="btn primary wide" onClick={onContinue}>
            {t('Continue')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="round choice">
      {segue && <SegueCard s={segue} count={blockLen(i)} onSkip={() => !segue.leaving && setSegue(segue.flipped ? { ...segue, leaving: true } : { ...segue, flipped: true })} />}
      <div className="round-bar">
        {theme && (
          <span key={q.th} className="pill theme-pill" style={{ '--tc': theme.color } as React.CSSProperties}>
            <CatIcon c={theme} size={18} /> {theme.name}
          </span>
        )}
        {mode === 'blitz' ? (
          <span className={`timer ${blitzLeft < 10 ? 'low' : ''}`}><Icon name="blitz" size={16} /> {Math.ceil(blitzLeft)}s</span>
        ) : mode === 'sudden' ? (
          <span className="pill">{t('💀 Streak {n}', { n: answers.filter(Boolean).length })}</span>
        ) : (
          <span className="pill">{t('Question {n}/{total}', { n: i + 1, total: qs.length })}</span>
        )}
        <span className="pill">{t('{n} pts', { n: score })}</span>
        {live?.them && theirs >= 0 && (
          <span className={`pill live-pill ${theirs > i ? 'done' : ''} ${live.coop && picked !== null && theirs > i ? (live.them.picks[i] === q.answer ? 'right' : 'wrong') : ''}`}>
            {live.them.name}:{' '}
            {theirs > i
              ? live.coop && picked !== null
                ? live.them.picks[i] === q.answer
                  ? t('right')
                  : t('wrong')
                : t('answered')
              : t('thinking…')}
          </span>
        )}
      </div>
      <div className="qbar">
        <div
          className="qbar-fill"
          style={{ width: `${((mode === 'blitz' ? blitzLeft / (spec.blitzTime ?? 60) : left / spec.perQuestion) * 100)}%` }}
        />
      </div>
      {mode === 'sudden' && picked !== null && picked !== q.answer && <div className="feedback bad center sudden-out">{t('💀 Out! One wrong answer ends it.')}</div>}
      {picked === null && <PowerBar can={can} onUse={applyPower} />}
      {saved && picked === null && <div className="feedback center power-saved"><span className="pu-icon">♥</span> {t('Second chance! That one doesn’t count. Try again.')}</div>}
      {q.img && (
        <div className={`q-img ${q.zoom ? 'zoom' : ''} ${picked !== null ? 'shown' : ''}`} key={`img-${i}-${swapN}`}>
          <img src={q.img} alt="" referrerPolicy="no-referrer" style={q.zoom ? ({ '--zoom-s': `${spec.perQuestion}s` } as React.CSSProperties) : undefined} />
        </div>
      )}
      <div className="question">{q.text}</div>
      {q.clues && (
        <ol className="clues" key={`clues-${i}-${swapN}`}>
          {q.clues
            .slice(0, picked !== null ? q.clues.length : Math.min(q.clues.length, 1 + Math.floor((1 - left / spec.perQuestion) * q.clues.length)))
            .map((c, k) => (
              <li key={k}>{c}</li>
            ))}
        </ol>
      )}
      {q.hint && picked === null && mode !== 'blitz' && left <= spec.perQuestion / 2 && (
        <div className="odd-hint">
          <Icon name="hint" size={16} /> {q.hint}
        </div>
      )}
      <div className={q.pics ? 'options pic-options' : 'options'}>
        {q.options.map((o, k) => {
          let cls = 'option';
          if (picked !== null) {
            if (k === q.answer) cls += ' right';
            else if (k === picked) cls += ' wrong';
            else cls += ' dim';
          } else if (struck.includes(k)) cls += ' wrong struck';
          else if (hidden.includes(k)) cls += ' vanished';
          return (
            <button key={k} className={cls} data-sfx="off" disabled={picked === null && (struck.includes(k) || hidden.includes(k))} onClick={() => answer(k, left)} aria-label={o || undefined}>
              {q.pics ? <PicOption p={q.pics[k]} /> : o}
            </button>
          );
        })}
      </div>
      {picked === -1 && <div className="feedback bad center">{t("⏰ Time's up!")}</div>}
      {waitGo && live?.them && <div className="live-wait center">{t('Waiting for {name}…', { name: live.them.name })}</div>}
      {picked !== null && review && (
        <>
          {q.why && <div className={`why ${picked === q.answer ? 'ok' : 'bad'}`}><Icon name="hint" size={18} /> {q.why}</div>}
          {proceed && (
            <ReviewBar
              key={i}
              game={review.game}
              category={review.category}
              item={choiceItem(q)}
              question={{ text: q.text, options: q.options, answer: q.options[q.answer], img: q.img, clues: q.clues, why: q.why }}
              last={i + 1 >= qs.length}
              onDone={proceed}
            />
          )}
        </>
      )}
      {picked !== null && q.why && !review && (
        <>
          <div className={`why ${picked === q.answer ? 'ok' : 'bad'}`}><Icon name="hint" size={18} /> {q.why}</div>
          {proceed && (
            <button className="btn primary wide" onClick={proceed}>
              {i + 1 >= qs.length ? t('See results') : t('Next →')}
            </button>
          )}
        </>
      )}
    </div>
  );
}

/** One picture answer: a photo, our own sketch or a formula card. */
function PicOption({ p }: { p: ImgOpt }) {
  const [broken, setBroken] = useState(false);
  if ('svg' in p) return <span className="pic pic-svg" dangerouslySetInnerHTML={{ __html: p.svg }} />;
  if ('formula' in p) return <span className="pic pic-formula">{p.formula}</span>;
  if (broken) return <span className="pic pic-formula">{p.wiki}</span>;
  return <img className="pic pic-photo" src={p.img} alt="" loading="eager" referrerPolicy="no-referrer" onError={() => setBroken(true)} />;
}
