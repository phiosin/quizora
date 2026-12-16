import { useEffect, useState } from 'react';
import { t } from '../../lib/i18n';
import { chapterOf, currentLevel, loadJourney, saveJourney, STEPS, stepsAt, BONUS_PCT, type GameKey, type JourneyState } from '../../lib/journey';
import { POWERUPS, type PowerUp } from '../../lib/powerups';
import { go } from '../../lib/router';
import { sfx } from '../../lib/sound';
import { Hearts } from '../../screens/Boss';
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
  quote: ['second', 'swap', 'fifty'],
  flags: ['second', 'swap', 'fifty'],
  logos: ['second', 'swap', 'fifty'],
  zoom: ['second', 'swap', 'fifty'],
  whoami: ['second', 'swap', 'fifty'],
  truefalse: ['second', 'swap'],
  hilo: ['second', 'swap'],
};
export function bossPowers(level: Parameters<typeof chapterOf>[0]): PowerUp[] {
  // the special game plus a mix of others: every power-up can come in handy
  void chapterOf(level);
  return POWERUPS.map((p) => p.id).filter((p) => Object.values(GAME_POWERS).some((ps) => ps?.includes(p)));
}

/** Stars this trail needs before the boss will fight you; below that, a bonus round is a must. */
export const DOOR_STARS = 4;

export interface Hop {
  /** The stop the climber stood on before this round. */
  from: number;
  /** Stars the round earned. */
  stars: number;
  /** A bonus round: share of the best possible score. */
  bonusPct?: number;
}

/**
 * The Arcade at a lair level, on one phone screen: the place, your climber, hearts and stops. After a round the
 * screen fades in, the climber hops one stop and the stars pop; "Ready" starts the next round. At the boss's door:
 * face the boss, or a bonus round (a must when the trail's rounds were too weak; 80 % earns a power-up).
 */
export default function LairScreen({
  j: j0,
  hop,
  nextGame,
  busy,
  onReady,
  onBonus,
  onBack,
}: {
  j: JourneyState;
  hop?: Hop | null;
  /** Name of the next round's game, if one is built. */
  nextGame?: string;
  busy?: boolean;
  onReady: () => void;
  onBonus: () => void;
  onBack: () => void;
}) {
  const [j, setJ] = useState(j0);
  useEffect(() => setJ(j0), [j0]);
  const level = currentLevel(j);
  const lair = LAIRS[level]!;
  const steps = stepsAt(j, level);
  const seen = j.camp?.[level] !== undefined;
  const [reached, setReached] = useState(() => (hop ? hop.from : steps));
  const [where, setWhere] = useState<number | null>(seen ? reached : null);
  const [pop, setPop] = useState(false);
  const atDoor = steps >= STEPS;

  useEffect(() => {
    if (!j.avatar) return;
    if (!seen) {
      const k = loadJourney();
      k.camp = { ...k.camp, [level]: steps };
      saveJourney(k);
    }
    if (!hop) return;
    const a = window.setTimeout(() => {
      setPop(true);
      if (hop.stars > 0) sfx.star();
    }, 350);
    const b = window.setTimeout(() => setReached(steps), 900);
    const c = window.setTimeout(() => setPop(false), 2600);
    return () => [a, b, c].forEach((x) => window.clearTimeout(x));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [j.avatar]);

  if (!j.avatar)
    return (
      <div className="screen">
        <AvatarPick
          onPick={(a) => {
            const k = loadJourney();
            k.avatar = a;
            saveJourney(k);
            setJ(k);
          }}
        />
      </div>
    );

  const boss = bossDef(lair.boss);
  const stop = where === null ? null : lair.stops[where];
  const stars = j.stars[level] ?? 0;
  return (
    <div className="lair-screen" style={{ '--boss': boss.glow } as React.CSSProperties}>
      <div className="lair-head">
        <button className="lair-back" onClick={onBack} aria-label={t('← Back')}>
          ←
        </button>
        <MedalBadge level={level} size={38} spin={!seen} />
        <div className="lair-name">
          <strong>{t(lair.title)}</strong>
          <span className="lair-steps">
            {Array.from({ length: STEPS }, (_, i) => (
              <i key={i} className={i < Math.min(reached, steps) ? 'on' : ''} />
            ))}
            <b className={atDoor ? 'on' : ''}>{t('Boss')}</b>
            <em>★ {stars}</em>
          </span>
        </div>
        <Hearts n={j.hearts} />
      </div>
      <div className="trail-wrap">
        <lair.Trail reached={reached} avatar={j.avatar as AvatarId} bossHere={atDoor} skipIntro={seen} onArrive={(s) => setWhere(s)} />
        {pop && hop && (
          <div className="lair-pop">
            {hop.bonusPct !== undefined ? <span className="lair-pct">{hop.bonusPct}%</span> : null}
            {hop.stars > 0 ? `+${hop.stars} ★` : t('No stars this time')}
          </div>
        )}
      </div>
      <div className="trail-caption" key={where ?? -1}>
        {stop && <span className="trail-where">{t(stop.name)}</span>}
        {stop ? t(stop.line) : t(lair.start)}
      </div>
      <div className="lair-actions">
        {atDoor ? (
          <Door j={j} onChange={setJ} onBonus={onBonus} busy={busy} />
        ) : (
          <>
            <span className="muted small">
              {t('Round {n} of {total}', { n: steps + 1, total: STEPS })}
              {nextGame ? ` · ${nextGame}` : ''}
            </span>
            <button className="btn primary wide big" disabled={busy} data-sfx="off" onClick={onReady}>
              {busy ? t('Building your game…') : t('Ready!')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/** The boss's door: face it, or a bonus round. */
function Door({ j, onChange, onBonus, busy }: { j: JourneyState; onChange: (j: JourneyState) => void; onBonus: () => void; busy?: boolean }) {
  const level = currentLevel(j);
  const boss = bossDef(LAIRS[level]!.boss);
  const stars = j.stars[level] ?? 0;
  const allowed = bossPowers(level);
  const must = stars < DOOR_STARS;
  const picked = (j.powerups ?? []).find((p) => allowed.includes(p));
  const pick = (p: PowerUp) => {
    sfx.toggle();
    const k = loadJourney();
    k.powerups = [p];
    saveJourney(k);
    onChange(k);
  };
  const bonusBtn = (primary: boolean, label: string) => (
    <button className={`btn wide ${primary ? 'primary big' : ''}`} disabled={busy} data-sfx="off" onClick={onBonus}>
      {busy ? t('Building your game…') : label}
    </button>
  );
  const face = (
    <button className="btn primary wide big" onClick={() => go('/boss')}>
      {picked
        ? t('Face {boss} with {power}', { boss: boss.name, power: POWERUPS.find((p) => p.id === picked)!.name })
        : t('Face {boss} now', { boss: boss.name })}
    </button>
  );
  if (must)
    return (
      <div className="boss-door">
        <strong>{t('{boss} laughs at you.', { boss: boss.name })}</strong>
        <span className="muted small">{t('Only {n} of {need} stars on this trail. Earn them in a bonus round, then come back.', { n: stars, need: DOOR_STARS })}</span>
        {bonusBtn(true, t('Bonus round'))}
      </div>
    );
  return (
    <div className="boss-door">
      <strong>{t('{boss} is waiting.', { boss: boss.name })}</strong>
      {j.bonus === 'won' && allowed.length > 0 ? (
        <>
          <span className="muted small">{t('Bonus round won! Pick a power-up for the fight.')}</span>
          <div className="powerups">
            {POWERUPS.map((p) => (
              <button key={p.id} className={`powerup ${picked === p.id ? 'on' : ''}`} disabled={!allowed.includes(p.id)} data-sfx="off" onClick={() => pick(p.id)}>
                <span className="pu-icon">{p.icon}</span>
                <b>{p.name}</b>
                <small>{allowed.includes(p.id) ? p.what : t('Not in this fight')}</small>
              </button>
            ))}
          </div>
          {face}
        </>
      ) : j.bonus === 'lost' ? (
        <>
          <span className="muted small">{t('Not quite {pct} % in the bonus round: no power-up this time.', { pct: BONUS_PCT })}</span>
          {face}
        </>
      ) : allowed.length ? (
        <>
          {face}
          {bonusBtn(false, t('Bonus round first: {pct} % earns a power-up', { pct: BONUS_PCT }))}
        </>
      ) : (
        <>
          <span className="muted small">{t('Power-ups work on questions, and {boss} has none. Just you and your wits.', { boss: boss.name })}</span>
          {face}
        </>
      )}
    </div>
  );
}
