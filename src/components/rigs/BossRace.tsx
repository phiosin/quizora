import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../../lib/i18n';
import { sfx } from '../../lib/sound';
import type { Level } from '../../lib/types';
import { AvatarIcon, type AvatarId } from './avatars';
import { BossRig, bossDef, type BossId } from './bosses';

/** Each lair races on its own thing: a tractor in the barn, a balloon over the old town, a piano on stage, a sub. */
type Ride = 'tractor' | 'balloon' | 'piano' | 'sub' | 'ship' | 'rock';
const RIDE: Record<Level, Ride> = { 1: 'tractor', 2: 'balloon', 3: 'piano', 4: 'sub', 5: 'ship', 6: 'rock' };
const TRACK: Record<Level, [string, string]> = {
  1: ['#2a3a1c', '#4a3520'],
  2: ['#1d2340', '#3a3550'],
  3: ['#3a1424', '#5a2a1a'],
  4: ['#0a2a3a', '#103848'],
  5: ['#0c2238', '#16405a'],
  6: ['#3a120a', '#5a2410'],
};

function Vehicle({ ride, color }: { ride: Ride; color: string }) {
  switch (ride) {
    case 'tractor':
      return (
        <svg viewBox="0 0 80 50" className="br-ride">
          <rect x="14" y="16" width="36" height="16" rx="3" fill={color} />
          <rect x="34" y="4" width="16" height="14" rx="2" fill={color} stroke="#0006" />
          <rect x="8" y="10" width="4" height="10" fill="#333" />
          <circle cx="44" cy="36" r="12" fill="#222" stroke="#555" strokeWidth="3" />
          <circle cx="16" cy="40" r="8" fill="#222" stroke="#555" strokeWidth="3" />
        </svg>
      );
    case 'balloon':
      return (
        <svg viewBox="0 0 80 50" className="br-ride">
          <ellipse cx="40" cy="14" rx="18" ry="14" fill={color} />
          <path d="M26 22 L34 40 M54 22 L46 40" stroke="#c9a46b" strokeWidth="1.5" />
          <rect x="32" y="38" width="16" height="10" rx="2" fill="#8a5a2a" />
        </svg>
      );
    case 'piano':
      return (
        <svg viewBox="0 0 80 50" className="br-ride">
          <path d="M8 18 H60 Q74 18 74 30 V36 H8 Z" fill="#111" stroke={color} strokeWidth="2" />
          <rect x="10" y="20" width="30" height="6" fill="#eee" />
          {[0, 1, 2, 3, 4].map((k) => (
            <rect key={k} x={12 + k * 6} y="20" width="3" height="4" fill="#111" />
          ))}
          <circle cx="16" cy="42" r="6" fill="#333" stroke="#777" strokeWidth="2" />
          <circle cx="62" cy="42" r="6" fill="#333" stroke="#777" strokeWidth="2" />
        </svg>
      );
    case 'sub':
      return (
        <svg viewBox="0 0 80 50" className="br-ride">
          <ellipse cx="40" cy="32" rx="32" ry="12" fill={color} />
          <rect x="34" y="12" width="14" height="12" rx="3" fill={color} />
          <circle cx="24" cy="32" r="4" fill="#9fe" />
          <circle cx="40" cy="32" r="4" fill="#9fe" />
          <path d="M72 32 l6 -6 v12 z" fill="#555" />
        </svg>
      );
    case 'ship':
      return (
        <svg viewBox="0 0 80 50" className="br-ride">
          <path d="M6 30 H74 L64 44 H16 Z" fill="#6a4020" />
          <path d="M40 4 V30 M40 6 L60 24 H40" stroke="#ddd" strokeWidth="2" fill={color} />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 80 50" className="br-ride">
          <path d="M8 40 Q14 18 40 16 Q66 18 72 40 Z" fill="#4a2a1a" stroke={color} strokeWidth="2" />
          <path d="M24 30 l4 -6 l4 6 M48 30 l4 -6 l4 6" stroke="#ff8a3a" strokeWidth="2" fill="none" />
        </svg>
      );
  }
}

const RACE_MS = 2400;

/**
 * After each boss round: you and the boss race through the lair (how far = points so far), then the boss turns
 * to you and gloats (ahead) or winces (behind).
 */
export default function BossRace({
  level,
  boss,
  avatar,
  round,
  total,
  me,
  them,
  line,
  onClose,
}: {
  level: Level;
  boss: BossId;
  avatar: AvatarId;
  round: number;
  total: number;
  me: { before: number; after: number };
  them: { before: number; after: number };
  /** What the boss says (defaults to its gloat / hurt line). */
  line?: string;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<'ready' | 'race' | 'talk'>('ready');
  const def = bossDef(boss);
  const ahead = me.after >= them.after;
  const last = round + 1 >= total;
  useEffect(() => {
    const a = window.setTimeout(() => {
      setPhase('race');
      sfx.start();
    }, 350);
    const b = window.setTimeout(() => {
      setPhase('talk');
      if (ahead) sfx.wrong();
      else sfx.bossCall(boss);
    }, 350 + RACE_MS);
    return () => [a, b].forEach((x) => window.clearTimeout(x));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const max = Math.max(me.after, them.after, 1);
  const at = (p: { before: number; after: number }) => 4 + ((phase === 'ready' ? p.before : p.after) / max) * 70; // % from the left
  const ride = RIDE[level];
  const [bg, ground] = TRACK[level];
  const diff = Math.abs(me.after - them.after);
  return createPortal(
    <div className={`br at-${phase}`} style={{ '--boss': def.glow, '--bg': bg, '--ground': ground } as React.CSSProperties} onClick={phase === 'talk' ? onClose : undefined}>
      <div className="br-head">
        <small>{t('After round {n} of {total}', { n: round + 1, total })}</small>
        <h2>{me.after === them.after ? t('Neck and neck!') : ahead ? t("You're ahead by {n}!", { n: diff }) : t('{name} leads by {n}', { name: def.name, n: diff })}</h2>
      </div>
      <div className="br-track">
        <div className="br-finish" />
        {[
          { who: 'me', p: me, color: '#3ad1c4' },
          { who: 'boss', p: them, color: def.glow },
        ].map(({ who, p, color }) => (
          <div key={who} className={`br-lane ${who}`}>
            <div className="br-racer" style={{ left: `${at(p)}%`, transitionDuration: `${RACE_MS}ms` }}>
              <div className="br-rider">{who === 'me' ? <AvatarIcon id={avatar} size={40} /> : <BossRig id={boss} mood="idle" size={52} />}</div>
              <Vehicle ride={ride} color={color} />
              <span className="br-score">{phase === 'ready' ? p.before : p.after}</span>
            </div>
          </div>
        ))}
      </div>
      {phase === 'talk' && (
        <div className="br-talk">
          <BossRig id={boss} mood={ahead ? 'hit' : 'gloat'} size={150} />
          <div className="br-bubble">“{line ?? t(ahead ? def.lines.hurt : def.lines.gloat)}”</div>
          <button className="btn primary wide" onClick={onClose}>
            {last ? t('See how it ends') : t('Next round →')}
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}
