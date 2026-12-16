import { useEffect, useState } from 'react';
import { t } from '../../lib/i18n';
import {
  allBeaten,
  bossReady,
  CAMPS,
  campOf,
  chapterOf,
  currentLevel,
  loadJourney,
  saveJourney,
  STAR_GOAL,
  type GameKey,
  type JourneyState,
} from '../../lib/journey';
import { POWERUPS, powerUpsEarned, type PowerUp } from '../../lib/powerups';
import { go } from '../../lib/router';
import { sfx } from '../../lib/sound';
import { Hearts } from '../../screens/Boss';
import JourneyPath from '../JourneyPath';
import type { AvatarId } from '../rigs/avatars';
import { bossDef, MedalBadge } from '../rigs/bosses';
import AvatarPick from './AvatarPick';
import { LAIRS } from './lairs';

/** Power-ups work on questions: which ones a boss's games allow. */
const GAME_POWERS: Partial<Record<GameKey, PowerUp[]>> = {
  quiz: ['second', 'swap', 'fifty'],
  odd: ['second', 'swap', 'fifty'],
  image: ['second', 'swap', 'fifty'],
  sudden: ['second', 'swap', 'fifty'],
  capitals: ['second', 'swap', 'fifty'],
  music: ['second', 'swap', 'fifty'],
  blitz: ['swap', 'fifty'],
  first: ['second', 'swap'],
};
export function bossPowers(level: Parameters<typeof chapterOf>[0]): PowerUp[] {
  const games = chapterOf(level).bossGames;
  if (!games.length) return ['second', 'swap', 'fifty']; // the final boss: anything goes
  return POWERUPS.map((p) => p.id).filter((p) => games.some((g) => GAME_POWERS[g]?.includes(p)));
}

/**
 * The Journey as a place: this level's lair, your climber at the camp your stars have reached (every 2 stars is a
 * camp, 8 reach the boss), hearts and stars. After a game it jumps from the old camp to the new one. At the boss's
 * door: face it now, or play on for power-ups.
 */
export default function LairPanel({ j: j0, gained = 0, onPlayOn }: { j: JourneyState; gained?: number; onPlayOn?: () => void }) {
  const [j, setJ] = useState(j0);
  const level = currentLevel(j);
  const lair = LAIRS[level];
  const stars = j.stars[level] ?? 0;
  const camp = campOf(stars);
  const shown = j.camp?.[level];
  // where the climber stands when the panel opens: the camp shown last time (or before this game's stars)
  const [start] = useState(() => Math.min(camp, shown ?? campOf(Math.max(0, stars - gained))));
  const [reached, setReached] = useState(start);
  const [where, setWhere] = useState<number | null>(shown === undefined ? null : start);
  const ready = bossReady(j);

  useEffect(() => {
    if (!lair || !j.avatar) return;
    // remember what was shown, then jump to where the stars say
    const k = loadJourney();
    k.camp = { ...k.camp, [level]: camp };
    saveJourney(k);
    if (camp !== start) {
      const id = window.setTimeout(() => setReached(camp), 700);
      return () => window.clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [j.avatar]);

  if (!lair || allBeaten(j)) return <JourneyPath j={j} />;

  if (!j.avatar)
    return (
      <AvatarPick
        onPick={(a) => {
          const k = loadJourney();
          k.avatar = a;
          saveJourney(k);
          setJ(k);
        }}
      />
    );

  const boss = bossDef(lair.boss);
  const stop = where === null ? null : lair.stops[where];
  const extra = Math.max(0, stars - STAR_GOAL);
  return (
    <div className="card lair-panel" style={{ '--boss': boss.glow } as React.CSSProperties}>
      <div className="lair-head">
        <MedalBadge level={level} size={46} spin={shown === undefined} />
        <div className="lair-name">
          <strong>{t(lair.title)}</strong>
          <span className="muted small">{t('Run {n}', { n: j.run })}</span>
        </div>
        <Hearts n={j.hearts} />
      </div>
      <div className="trail-stars" title={t('Every 2 stars move you one camp; {goal} reach the boss', { goal: STAR_GOAL })}>
        {Array.from({ length: STAR_GOAL }, (_, i) => (
          <span key={i} className={i < stars ? 'on' : ''}>
            ★
          </span>
        ))}
        {extra > 0 && <em>+{extra}</em>}
      </div>
      <div className="trail-wrap">
        <lair.Trail reached={reached} avatar={j.avatar as AvatarId} bossHere={ready} skipIntro={shown !== undefined} onArrive={(s) => setWhere(s)} />
      </div>
      <div className="trail-caption" key={where ?? -1}>
        {stop && <span className="trail-where">{t(stop.name)}</span>}
        {stop ? t(stop.line) : t(lair.start)}
      </div>
      {!ready && camp < CAMPS && (
        <p className="muted small center">
          {stars % 2 ? t('One more star to the next camp.') : t('Every 2 stars move you one camp. {n} more to reach {boss}.', { n: STAR_GOAL - stars, boss: boss.name })}
        </p>
      )}
      {ready && <BossDoor j={j} onChange={setJ} onPlayOn={onPlayOn} />}
    </div>
  );
}

/** At the boss's door: face it now, or play on. Every 2 stars beyond the goal earn a power-up (max 2). */
export function BossDoor({ j, onChange, onPlayOn }: { j: JourneyState; onChange?: (j: JourneyState) => void; onPlayOn?: () => void }) {
  const level = currentLevel(j);
  const boss = bossDef(LAIRS[level]?.boss ?? 'owl');
  const stars = j.stars[level] ?? 0;
  const earned = powerUpsEarned(stars, STAR_GOAL);
  const allowed = bossPowers(level);
  const picked = (j.powerups ?? []).filter((p) => allowed.includes(p)).slice(0, earned);
  const games = chapterOf(level).bossGames;
  const toggle = (p: PowerUp) => {
    sfx.toggle();
    const k = loadJourney();
    const on = picked.includes(p);
    k.powerups = on ? picked.filter((x) => x !== p) : [...picked, p];
    saveJourney(k);
    onChange?.(k);
  };
  return (
    <div className="boss-door" style={{ '--boss': boss.glow } as React.CSSProperties}>
      <strong>{t('{boss} is waiting.', { boss: boss.name })}</strong>
      <span className="muted">{allowed.length ? t('Face the boss now, or play on: every 2 extra stars earn a power-up (up to 2). Unused power-ups are gone after this fight.') : t('Face the boss now, or play on first.')}</span>
      {allowed.length === 0 ? (
        <span className="muted small">
          {t('Power-ups work on questions, and {boss}’s games ({games}) have none. Just you and your wits.', {
            boss: boss.name,
            games: games.map((g) => t(GAME_NAMES[g] ?? g)).join(', '),
          })}
        </span>
      ) : (
        <>
          <div className="powerups">
            {POWERUPS.map((p) => {
              const on = picked.includes(p.id);
              const usable = allowed.includes(p.id);
              const full = picked.length >= earned && !on;
              return (
                <button key={p.id} className={`powerup ${on ? 'on' : ''}`} disabled={!usable || full} data-sfx="off" onClick={() => toggle(p.id)}>
                  <span className="pu-icon">{p.icon}</span>
                  <b>{p.name}</b>
                  <small>{usable ? p.what : t('Not in this fight')}</small>
                </button>
              );
            })}
          </div>
          <div className="muted pu-count">
            {earned === 0
              ? t('No power-ups yet: 2 extra stars earn one.')
              : earned === 1
                ? t('1 power-up earned: pick one.')
                : t('{n} power-ups earned: pick them.', { n: earned })}
          </div>
        </>
      )}
      <div className="door-choice">
        <button className="btn primary" onClick={() => go('/boss')}>
          {!allowed.length
            ? t('Face {boss} now', { boss: boss.name })
            : picked.length === 0
              ? t('Face {boss} now, without power-ups', { boss: boss.name })
              : picked.length === 1
                ? t('Face {boss} now, with 1 power-up', { boss: boss.name })
                : t('Face {boss} now, with {n} power-ups', { boss: boss.name, n: picked.length })}
        </button>
        {onPlayOn && (
          <button className="btn" onClick={onPlayOn}>
            {allowed.length && earned < 2 ? t('Play on for power-ups') : t('Play another game first')}
          </button>
        )}
      </div>
    </div>
  );
}

const GAME_NAMES: Partial<Record<GameKey, string>> = {
  timeline: 'Timeline',
  hop: 'Border Hop',
  year: 'Year guess',
  first: 'Which came first?',
  cascade: 'Cascade',
};
