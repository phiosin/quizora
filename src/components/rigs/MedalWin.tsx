import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { sfx } from '../../lib/sound';
import { t } from '../../lib/i18n';
import { Medal, MEDAL } from './bosses';

/**
 * A boss is beaten: its medal flies off its chest into the middle of the screen, big and spinning, with the
 * lair's emblem in close-up ("Bronze · The Old Barn"). Then it shrinks into your trophy case, where every medal
 * of this run sits in its slot: the collection grows as the run goes on.
 */
type Phase = 'zoom' | 'case';

export default function MedalWin({ level, lair, have, from, onDone }: { level: number; lair: string; have: number[]; from?: DOMRect | null; onDone: () => void }) {
  const [phase, setPhase] = useState<Phase>('zoom');
  const [landed, setLanded] = useState(false);
  const [, , , metal] = MEDAL[level];
  const name = metal[0] + metal.slice(1).toLowerCase();

  useEffect(() => {
    sfx.newBest();
    const ids = [
      window.setTimeout(() => setPhase('case'), 2600),
      window.setTimeout(() => {
        setLanded(true);
        sfx.drop();
        sfx.star();
      }, 3350),
    ];
    return () => ids.forEach(clearTimeout);
  }, []);

  // start where the boss wore it
  const dx = from ? from.left + from.width / 2 - window.innerWidth / 2 : 0;
  const dy = from ? from.top + from.height / 2 - window.innerHeight / 2 : 0;

  return createPortal(
    <div className={`mw at-${phase}`} onClick={() => phase === 'case' && landed && onDone()}>
      {phase === 'zoom' && (
        <div className="mw-zoom">
          <div className="mw-rays" />
          <svg className="mw-medal" viewBox="-30 -50 60 82" style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as React.CSSProperties}>
            <Medal level={level} x={0} y={4} r={26} />
          </svg>
          <div className="mw-title">
            <small>{t(name)}</small>
            <strong>{lair}</strong>
            <span>{t('conquered!')}</span>
          </div>
        </div>
      )}
      {phase === 'case' && (
        <div className="mw-case-wrap">
          <div className="mw-case-title">{t('Your trophy case')}</div>
          <div className="mw-case-box">
          <svg className="mw-case" viewBox="0 0 300 180">
            <defs>
              <linearGradient id="mw-wood" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#6a3a24" />
                <stop offset="1" stopColor="#3a1e14" />
              </linearGradient>
              <linearGradient id="mw-glass" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0.12" />
                <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.02" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0.08" />
              </linearGradient>
            </defs>
            <rect x="6" y="6" width="288" height="168" rx="10" fill="url(#mw-wood)" stroke="#120d1f" strokeWidth="3" />
            <rect x="18" y="18" width="264" height="144" rx="4" fill="#1a1028" stroke="#120d1f" strokeWidth="2" />
            <path d="M18 92 L282 92" stroke="#6a3a24" strokeWidth="6" />
            {[1, 2, 3, 4, 5, 6].map((lv) => {
              const col = (lv - 1) % 3;
              const row = Math.floor((lv - 1) / 3);
              const x = 62 + col * 88;
              const y = 74 + row * 72;
              const got = have.includes(lv) || (lv === level && landed);
              return (
                <g key={lv} className={lv === level && landed ? 'mw-slot new' : 'mw-slot'}>
                  <ellipse cx={x} cy={y + 12} rx="22" ry="4" fill="#000" opacity="0.4" />
                  {got ? (
                    <Medal level={lv} x={x} y={y - 6} r={15} />
                  ) : (
                    <g opacity="0.22">
                      <circle cx={x} cy={y - 6} r="15" fill="none" stroke="#fff" strokeWidth="1.5" strokeDasharray="3 3" />
                      <text x={x} y={y - 1} textAnchor="middle" fontSize="14" fontWeight="900" fill="#fff">
                        ?
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
            <rect x="18" y="18" width="264" height="144" rx="4" fill="url(#mw-glass)" />
            <path d="M40 24 L80 24 L30 150 L22 150Z" fill="#fff" opacity="0.05" />
          </svg>
          {!landed && (() => {
            const x = 62 + ((level - 1) % 3) * 88;
            const y = 74 + Math.floor((level - 1) / 3) * 72 - 6;
            const k = 15 / 26;
            return (
              <svg
                className="mw-fly"
                viewBox="-30 -50 60 82"
                style={{ left: x - 30 * k, top: y - 54 * k, width: 60 * k, height: 82 * k, '--fx': `${150 - x}px`, '--fy': `${-60 - y}px` } as React.CSSProperties}
              >
                <Medal level={level} x={0} y={4} r={26} />
              </svg>
            );
          })()}
          </div>
          <div className="mw-count">{t('{n} of 6 medals this run', { n: have.filter((l) => l !== level).length + 1 })}</div>
          {landed && (
            <button className="btn primary" onClick={onDone}>
              {t('Onwards')}
            </button>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}
