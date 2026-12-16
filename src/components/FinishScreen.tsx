import type { IconName } from '../assets/icons';
import { Icon } from './Icon';
import { useEffect, useMemo, useRef, useState } from 'react';
import { APP_URL, arcadeBoard, headlineOf, inviteText, ratingOf, type BoardEntry } from '../lib/finish';
import { t } from '../lib/i18n';
import { sfx } from '../lib/sound';
import type { Level, RoundResult } from '../lib/types';

export interface FinishRow {
  icon: IconName;
  name: string;
  sub?: string;
  result: RoundResult | null | undefined;
  /** Journey stars this round earned. */
  stars?: number;
  /** Most points the round could give (shows the round's percentage). */
  max?: number;
}

interface Props {
  /** e.g. "Arcade · Gold" */
  title: string;
  rows: FinishRow[];
  total: number;
  /** Duels: the other side. */
  opponent?: { name: string; total: number; finished: boolean };
  /** Arcade at a fixed level: show the place on that level's high score list. */
  rankLevel?: Level;
  levelName?: string;
  /** The score is already stored where the high score list reads it. */
  counted?: boolean;
  /** A solo game (not a duel), for the high score list. */
  solo?: boolean;
  newBest?: boolean;
  againLabel: string;
  onAgain: () => void;
  onClose: () => void;
  /** Share of the best possible score (0–100). */
  pct?: number;
  /** Extra content under the total (journey stars, a boss appearing…). */
  children?: React.ReactNode;
}

const STEP_MS = 750;

/** The end of a game: rounds one by one with a verdict, the total, the high score place, play again and share. */
export default function FinishScreen({ title, rows, total, opponent, rankLevel, levelName, counted, solo, newBest, pct, againLabel, onAgain, onClose, children }: Props) {
  const [shown, setShown] = useState(0); // rows revealed so far; rows.length + 1 = total shown too
  const [count, setCount] = useState(0);
  const [board, setBoard] = useState<{ list: BoardEntry[]; rank: number } | null>(null);
  const [showBoard, setShowBoard] = useState(false);
  const rank = board && { rank: board.rank, of: board.list.length };
  const [copied, setCopied] = useState(false);
  const done = shown > rows.length;
  const raf = useRef(0);

  // Reveal the rounds one after another, then the total
  useEffect(() => {
    if (done) return;
    const id = window.setTimeout(() => {
      setShown((s) => s + 1);
      if (shown < rows.length) (rows[shown]?.stars ? sfx.star() : sfx.tick());
    }, shown === 0 ? 900 : STEP_MS);
    return () => window.clearTimeout(id);
  }, [shown, done, rows.length]);

  // Count the total up once it's its turn
  useEffect(() => {
    if (!done) return;
    sfx.finish();
    if (newBest) window.setTimeout(sfx.newBest, 650);
    const start = performance.now();
    const run = (now: number) => {
      const p = Math.min(1, (now - start) / 1100);
      setCount(Math.round(total * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf.current = requestAnimationFrame(run);
    };
    raf.current = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf.current);
  }, [done, total]);

  useEffect(() => {
    if (rankLevel === undefined) return;
    let alive = true;
    arcadeBoard(rankLevel, total, !!counted, !!solo).then((b) => alive && setBoard(b));
    return () => {
      alive = false;
    };
  }, [rankLevel, total, counted, solo]);

  const skip = () => {
    if (!done) setShown(rows.length + 1);
  };

  const confetti = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        dur: 2.2 + Math.random() * 1.6,
        color: ['var(--pink)', 'var(--teal)', 'var(--yellow)', 'var(--purple)', 'var(--orange)'][i % 5],
        rot: Math.random() * 360,
      })),
    [],
  );

  const text = inviteText(total, levelName);
  const enc = encodeURIComponent;
  const shareNative = () => navigator.share?.({ title: 'Quizora', text, url: APP_URL }).catch(() => {});
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text} ${APP_URL}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  const outcome = opponent?.finished ? (total > opponent.total ? 'win' : total < opponent.total ? 'lose' : 'draw') : null;

  return (
    <div className="gameover" onClick={skip}>
      <div className="gameover-confetti" aria-hidden>
        {confetti.map((c, i) => (
          <i
            key={i}
            style={{ left: `${c.left}%`, background: c.color, animationDelay: `${c.delay}s`, animationDuration: `${c.dur}s`, rotate: `${c.rot}deg` }}
          />
        ))}
      </div>
      <div className="gameover-inner">
        <div className="gameover-flag"><Icon name="flag" size={56} /></div>
        <h1 className="gameover-title">{t('Game over!')}</h1>
        <div className="muted small">{title}</div>

        <div className="gameover-rows">
          {rows.map((r, i) => {
            const rating = ratingOf(r.result, i);
            return (
              <div key={i} className={`gameover-row ${i < shown ? 'in' : ''}`} style={{ '--d': `${i * 0.05}s` } as React.CSSProperties}>
                <span className="gameover-emoji"><Icon name={r.icon} size={30} /></span>
                <div className="gameover-name">
                  <strong>{r.name}</strong>
                  {r.sub && <small>{r.sub}</small>}
                  {i < shown && (
                    <span className="gameover-tags">
                      <span className={`gameover-rating r${rating.tier}`}>{rating.text}</span>
                      {!!r.stars && <span className="gameover-stars">+{r.stars} <Icon name="star" size={16} /></span>}
                    </span>
                  )}
                </div>
                <span className="gameover-pts">
                  {r.result?.score ?? 0}
                  {r.max ? <small className="gameover-pct-row">{Math.min(100, Math.round((100 * (r.result?.score ?? 0)) / r.max))}%</small> : null}
                </span>
              </div>
            );
          })}
        </div>

        <div className={`gameover-total ${done ? 'in' : ''}`}>
          <div className="gameover-headline">{headlineOf(rows.map((r) => r.result))}</div>
          <div className="big-score">{count}</div>
          <div className="muted">{t('points in total')}</div>
          {done && pct !== undefined && (
            <div className="pct-best gameover-pct">
              <div className="pct-bar">
                <div style={{ width: `${pct}%` }} />
              </div>
              {(() => {
                const [a, b = ''] = t('{pct} of the best possible score').split('{pct}');
                return (
                  <>
                    {a}
                    <strong>{pct}%</strong>
                    {b}
                  </>
                );
              })()}
            </div>
          )}
          {done && newBest && <div className="new-best">{t('🏆 New personal best!')}</div>}
          {done && rank && (
            <div className="gameover-rank">
              <span className="gameover-rank-n">#{rank.rank}</span>
              <span>{t('of {n} on the {level} Arcade high score list', { n: rank.of, level: levelName ?? '' })}</span>
            </div>
          )}
          {done && opponent && (
            <div className={`gameover-vs ${outcome ?? 'wait'}`}>
              {outcome === 'win'
                ? t('🏆 You beat {name} ({a} : {b})!', { name: opponent.name, a: total, b: opponent.total })
                : outcome === 'lose'
                  ? t('😅 {name} won ({a} : {b})', { name: opponent.name, a: total, b: opponent.total })
                  : outcome === 'draw'
                    ? t('🤝 Draw with {name}!', { name: opponent.name })
                    : t('⏳ {name} is still playing. You’ll see who won soon.', { name: opponent.name })}
            </div>
          )}
        </div>

        {done && children && (
          <div className="gameover-extra" onClick={(e) => e.stopPropagation()}>
            {children}
          </div>
        )}
        {done && (
          <div className="gameover-actions" onClick={(e) => e.stopPropagation()}>
            <button className="btn primary wide big gameover-again" onClick={onAgain}>
              {againLabel}
            </button>
            {board && (
              <button className="btn wide" onClick={() => setShowBoard(true)}>
                {t('🏆 View the high score list')}
              </button>
            )}
            <div className="gameover-share">
              <div className="gameover-share-title">{t('📣 Enjoying Quizora? Tell your friends!')}</div>
              {'share' in navigator && (
                <button className="btn wide" onClick={shareNative}>
                  {t('📤 Share with friends')}
                </button>
              )}
              <div className="gameover-share-row">
                <a className="btn small share-wa" href={`https://wa.me/?text=${enc(`${text} ${APP_URL}`)}`} target="_blank" rel="noreferrer">
                  WhatsApp
                </a>
                <a className="btn small share-tg" href={`https://t.me/share/url?url=${enc(APP_URL)}&text=${enc(text)}`} target="_blank" rel="noreferrer">
                  Telegram
                </a>
                <button className="btn small ghost" onClick={copy}>
                  {copied ? t('✓ Copied') : t('🔗 Copy link')}
                </button>
              </div>
            </div>
            <button className="link center" onClick={onClose}>
              {t('See the details')}
            </button>
          </div>
        )}
        {!done && <div className="muted small gameover-skip">{t('Tap to skip')}</div>}
      </div>
      {showBoard && board && <HighScores title={t('{level} Arcade high scores', { level: levelName ?? '' })} board={board} onClose={() => setShowBoard(false)} />}
    </div>
  );
}

const TOP = 20;

/** The whole list of a level, best first; this game is highlighted (and shown even outside the top). */
function HighScores({ title, board, onClose }: { title: string; board: { list: BoardEntry[]; rank: number }; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector('.hs-row.current')?.scrollIntoView({ block: 'center' });
  }, []);
  const medal = (i: number) => (i < 3 ? <Icon name="medal" size={20} className={`medal-${i}`} /> : String(i + 1));
  const row = (e: BoardEntry, i: number) => (
    <div key={i} className={`hs-row ${e.current ? 'current' : ''} ${e.mine ? 'mine' : ''}`}>
      <span className="hs-place">{medal(i)}</span>
      <span className="hs-name">
        {e.name || t('You')}
        <small>
          {e.solo ? t('solo') : t('duel')}
          {e.when ? ` · ${new Date(e.when).toLocaleDateString()}` : ''}
          {e.current ? ` · ${t('this game')}` : ''}
        </small>
      </span>
      <strong className="hs-score">{e.score}</strong>
    </div>
  );
  const inTop = board.rank <= TOP;
  return (
    <div
      className="hs-sheet"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div className="hs-card" ref={ref} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <p className="muted small">{t('Place {rank} of {n} games at this level', { rank: board.rank, n: board.list.length })}</p>
        <div className="hs-list">
          {board.list.slice(0, TOP).map(row)}
          {!inTop && (
            <>
              <div className="hs-gap">⋯</div>
              {row(board.list[board.rank - 1], board.rank - 1)}
            </>
          )}
        </div>
        <button className="btn primary wide" onClick={onClose}>
          {t('Close')}
        </button>
      </div>
    </div>
  );
}
