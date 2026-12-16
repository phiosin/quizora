import { useEffect, useState } from 'react';
import { BossFace, BOSS_FACE, Icon, levelIcon } from './Icon';
import { LEVEL_NAMES, LEVELS } from '../lib/categories';
import { t, tn } from '../lib/i18n';
import { allBeaten, bossReady, chapterOf, currentLevel, STAR_GOAL, type JourneyState } from '../lib/journey';
import type { Level } from '../lib/types';
import { go } from '../lib/router';
import { Hearts } from '../screens/Boss';

/** The six levels as a path, the star bar of the current one, and its boss. */
export default function JourneyPath({ j }: { j: JourneyState }) {
  const cur = currentLevel(j);
  const done = allBeaten(j);
  const stars = Math.min(STAR_GOAL, j.stars[cur] ?? 0);
  const boss = chapterOf(cur).boss;
  const ready = bossReady(j);
  return (
    <div className="card journey">
      <div className="journey-run">
        <span className="hand">{t('Run {n}', { n: j.run })}</span>
        <Hearts n={j.hearts} />
      </div>
      {j.lastRun && j.run > 1 && !j.beaten.length && (j.stars[1] ?? 0) === 0 && (
        <p className="muted small center">{t('Last run: you reached {level}. Unlocked games stay with you.', { level: LEVEL_NAMES[j.lastRun.reached] })}</p>
      )}
      <div className="journey-path">
        {LEVELS.map((l, i) => {
          const state = j.beaten.includes(l) ? 'beaten' : l === cur ? 'current' : 'locked';
          return (
            <div key={l} className={`jp-step ${state}`}>
              {i > 0 && <span className="jp-line" />}
              <span className="jp-dot" title={LEVEL_NAMES[l]}>
                <Icon name={state === 'locked' ? 'lock' : levelIcon(l)} size={24} />
              </span>
              {state === 'beaten' && <span className="jp-check">✓</span>}
              <span className="jp-name">{LEVEL_NAMES[l]}</span>
            </div>
          );
        })}
      </div>
      {done ? (
        <div className="journey-done">{t('👑 Journey complete! You beat the Grandmaster.')}</div>
      ) : (
        <div className="journey-now">
          <div className="journey-stars">
            <div className="muted small">
              {LEVEL_NAMES[cur]} ·{' '}
              {ready ? t('The boss is waiting!') : t('⭐ {n}/{goal} to summon the boss', { n: stars, goal: STAR_GOAL })}
            </div>
            <div className="star-bar">
              <div style={{ width: `${(stars / STAR_GOAL) * 100}%` }} />
            </div>
          </div>
          <button className={`journey-boss ${ready ? 'ready' : ''}`} disabled={!ready} onClick={() => go('/boss')} title={boss.name}>
            <BossFace name={BOSS_FACE[cur]} size={46} className="jb-emoji" />
            <span className="jb-label">{ready ? t('⚔️ Challenge') : boss.name}</span>
          </button>
        </div>
      )}
    </div>
  );
}

/** Slides in when the boss can be summoned. */
export function BossCard({ level, onChallenge }: { level: Parameters<typeof chapterOf>[0]; onChallenge: () => void }) {
  const boss = chapterOf(level).boss;
  return (
    <div className="boss-card">
      <BossFace name={BOSS_FACE[level]} size={64} className="boss-avatar" />
      <div className="boss-text">
        <small>{t('A boss appears!')}</small>
        <strong>{boss.name}</strong>
        <em>“{boss.taunt}”</em>
      </div>
      <button className="btn primary" onClick={onChallenge}>
        {t('⚔️ Challenge')}
      </button>
    </div>
  );
}

/**
 * After a game: the way to this level's boss. One stamp per game played here (stars earned),
 * the newest one pressed in, ghost stops for the games still likely needed, then the boss.
 */
export function BossProgress({ j, level, gained }: { j: JourneyState; level: Level; gained: number }) {
  const boss = chapterOf(level).boss;
  const log = j.log?.[level] ?? [];
  const have = Math.min(STAR_GOAL, j.stars[level] ?? 0);
  const before = Math.max(0, Math.min(STAR_GOAL, (j.stars[level] ?? 0) - gained));
  const ready = bossReady(j) && currentLevel(j) === level;
  const need = STAR_GOAL - have;
  const avg = log.length ? Math.max(1, log.reduce((a, b) => a + b, 0) / log.length) : 6;
  const left = ready ? 0 : Math.min(9, Math.max(1, Math.ceil(need / avg)));
  const shown = log.slice(-5);
  const [fill, setFill] = useState(before);
  useEffect(() => {
    const id = window.setTimeout(() => setFill(have), 350);
    return () => window.clearTimeout(id);
  }, [have]);
  return (
    <div className="boss-progress">
      <div className="bp-head">
        <span className={`level-badge l${level}`}>
          <Icon name={levelIcon(level)} size={16} /> {LEVEL_NAMES[level]}
        </span>
        <span className="hand">{t('Game {n} on the way to the boss', { n: log.length })}</span>
      </div>
      <div className="bp-trail">
        {log.length > shown.length && <span className="bp-more">…</span>}
        {shown.map((n, i) => {
          const isNew = i === shown.length - 1;
          return (
            <span key={log.length - shown.length + i} className={`bp-stop ${isNew ? 'new' : ''} ${n ? '' : 'empty'}`}>
              <strong>+{n}</strong>
              <Icon name="star" size={13} />
            </span>
          );
        })}
        {Array.from({ length: Math.min(4, left) }, (_, i) => (
          <span key={`g${i}`} className="bp-stop ghost" />
        ))}
        {left > 4 && <span className="bp-more">…</span>}
        <span className={`bp-boss ${ready ? 'ready' : ''}`} title={boss.name}>
          <BossFace name={BOSS_FACE[level]} size={44} />
        </span>
      </div>
      <div className="star-bar bp-bar">
        <div style={{ width: `${(fill / STAR_GOAL) * 100}%` }} />
      </div>
      <div className="bp-text">
        {ready
          ? t('{boss} is waiting for you!', { boss: boss.name })
          : left === 1
            ? tn(need, '1 more star to {boss}: one good game could do it', '{n} more stars to {boss}: one good game could do it', { boss: boss.name })
            : t('{n} more stars to {boss}: about {g} more games', { n: need, boss: boss.name, g: left })}
      </div>
    </div>
  );
}
