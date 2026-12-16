import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { sfx } from '../../lib/sound';
import { t } from '../../lib/i18n';
import { AvatarIcon, type AvatarId } from './avatars';
import BossSays from './BossSays';
import { BossRig, bossDef, Medal, MEDAL, type BossId, type BossMood } from './bosses';

/**
 * Reaching a boss: you get spotted. The screen goes dark, a "!" pops over you, the boss's eyes light up far away
 * and come closer while it calls (Grimhoot hoots); the screen is slashed away in the boss's colour, and you're
 * face to face on the versus screen, where the boss trash-talks you. Tap "Fight!" to start.
 */
type Phase = 'spot' | 'wipe' | 'vs';

export default function BossEncounter({ boss, avatar, line, onFight }: { boss: BossId; avatar: AvatarId; line?: string; onFight: () => void }) {
  const def = bossDef(boss);
  const [phase, setPhase] = useState<Phase>('spot');
  const [mood, setMood] = useState<BossMood>('appear');
  const [talk, setTalk] = useState(false);
  const [ready, setReady] = useState(false);
  const color = def.glow;
  const level = def.level;

  useEffect(() => {
    const ids = [
      window.setTimeout(() => sfx.bossCall(boss), 350),
      window.setTimeout(() => sfx.battle(), 1250),
      window.setTimeout(() => {
        setPhase('wipe');
        sfx.wipe();
      }, 2450),
      window.setTimeout(() => setPhase('vs'), 3100),
      window.setTimeout(() => sfx.slam(), 3550),
      window.setTimeout(() => {
        setMood('talk');
        setTalk(true);
      }, 4300),
    ];
    return () => ids.forEach(clearTimeout);
  }, [boss]);

  // Rendered at the top of the page: a fixed overlay inside an animated card would be stuck in the card
  return createPortal(
    <div className={`enc phase-${phase}`} style={{ '--boss': color } as React.CSSProperties}>
      {phase !== 'vs' && (
        <div className="enc-spot">
          <svg className="enc-eyes" viewBox="0 0 100 40" aria-hidden>
            <defs>
              <filter id="enc-glow" x="-100%" y="-100%" width="300%" height="300%">
                <feGaussianBlur stdDeviation="2" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <g filter="url(#enc-glow)" fill={color}>
              <path d="M14 20 Q28 8 44 24 Q28 28 14 20Z" />
              <path d="M86 20 Q72 8 56 24 Q72 28 86 20Z" />
            </g>
            <circle cx="31" cy="20" r="2.4" fill="#000" />
            <circle cx="69" cy="20" r="2.4" fill="#000" />
          </svg>
          <div className="enc-me">
            <div className="enc-bang">!</div>
            <AvatarIcon id={avatar} size={56} />
          </div>
        </div>
      )}
      {phase === 'wipe' && (
        <div className="enc-bars">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} style={{ animationDelay: `${i * 45}ms` }} className={i % 2 ? 'l' : 'r'} />
          ))}
        </div>
      )}
      {phase === 'vs' && (
        <div className="enc-vs">
          <div className="enc-boss-side">
            <div className="enc-plate">
              <svg width="34" height="44" viewBox="-17 -36 34 48">
                <Medal level={level} x={0} y={0} r={13} />
              </svg>
              <div>
                <small>{t('{metal} BOSS', { metal: t(MEDAL[level][3]) })}</small>
                <strong>{def.name}</strong>
              </div>
            </div>
            <div className="enc-boss">
              <BossRig id={boss} mood={mood} size={210} />
            </div>
          </div>
          <div className="enc-slash">VS</div>
          <div className="enc-me-side">
            <AvatarIcon id={avatar} size={86} />
          </div>
          <div className="enc-talk">
            {talk && (
              <BossSays
                text={line ?? def.lines.intro}
                voice={def.voice}
                color={color}
                onDone={() => {
                  setMood('taunt');
                  setReady(true);
                }}
              />
            )}
          </div>
          <button className={`btn primary enc-fight ${ready ? 'on' : ''}`} onClick={onFight}>
            {t('Fight!')}
          </button>
        </div>
      )}
      {phase !== 'vs' && (
        <button className="enc-skip" onClick={() => setPhase('vs')}>
          {t('Skip ›')}
        </button>
      )}
    </div>,
    document.body,
  );
}
