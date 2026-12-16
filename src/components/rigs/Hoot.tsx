import { useEffect, useRef } from 'react';
import { EASE, Player, type Rig } from '../../lib/anim';

/** What a boss is doing. Every boss rig has these clips. */
export type BossMood = 'idle' | 'taunt' | 'hit' | 'gloat' | 'defeated';

const INK = '#1b1733';
const FEATHER = '#8b5e3c';
const DARK = '#6a4227';
const FACE = '#dcbd8f';
const CREAM = '#efdcb6';
const GOLD = '#e8b64c';

/** Professor Hoot's clips. Parts are named with data-part in the drawing below. */
export const HOOT_RIG: Rig = {
  idle: {
    duration: 3400,
    loop: true,
    tracks: [
      { part: 'body', frames: [{ transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(-3px) scale(1.01,1.025)' }, { transform: 'translateY(0) scale(1,1)' }] },
      { part: 'head', duration: 5200, frames: [{ transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(-3deg)' }] },
      { part: 'wingL', frames: [{ transform: 'rotate(0)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(0)' }] },
      { part: 'wingR', frames: [{ transform: 'rotate(0)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0)' }] },
      { part: 'tassel', duration: 2600, frames: [{ transform: 'rotate(-6deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(-6deg)' }] },
    ],
  },
  taunt: {
    duration: 1400,
    then: 'idle',
    tracks: [
      { part: 'head', frames: [{ transform: 'rotate(0)' }, { transform: 'rotate(-12deg)', offset: 0.25 }, { transform: 'rotate(-12deg)', offset: 0.75 }, { transform: 'rotate(0)' }] },
      {
        part: 'wingR',
        easing: EASE.back,
        frames: [
          { transform: 'rotate(0)' },
          { transform: 'rotate(-75deg)', offset: 0.25 },
          { transform: 'rotate(-58deg)', offset: 0.42 },
          { transform: 'rotate(-75deg)', offset: 0.58 },
          { transform: 'rotate(-58deg)', offset: 0.74 },
          { transform: 'rotate(0)' },
        ],
      },
      { part: 'brows', frames: [{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)', offset: 0.2 }, { transform: 'translateY(-6px)', offset: 0.8 }, { transform: 'translateY(0)' }] },
      { part: 'beak', frames: [{ transform: 'scaleY(1)' }, { transform: 'scaleY(1.3)', offset: 0.3 }, { transform: 'scaleY(1)', offset: 0.45 }, { transform: 'scaleY(1.3)', offset: 0.6 }, { transform: 'scaleY(1)' }] },
    ],
  },
  hit: {
    duration: 800,
    then: 'idle',
    easing: EASE.out,
    tracks: [
      {
        part: 'body',
        frames: [
          { transform: 'translateX(0) scale(1,1)' },
          { transform: 'translateX(-10px) scale(1.08,0.92)', offset: 0.15 },
          { transform: 'translateX(8px) scale(0.97,1.03)', offset: 0.4 },
          { transform: 'translateX(-4px) scale(1,1)', offset: 0.65 },
          { transform: 'translateX(0) scale(1,1)' },
        ],
      },
      { part: 'head', frames: [{ transform: 'rotate(0)' }, { transform: 'rotate(10deg)', offset: 0.2 }, { transform: 'rotate(-6deg)', offset: 0.55 }, { transform: 'rotate(0)' }] },
      { part: 'brows', frames: [{ transform: 'translateY(0)' }, { transform: 'translateY(5px)', offset: 0.2 }, { transform: 'translateY(5px)', offset: 0.8 }, { transform: 'translateY(0)' }] },
      { part: 'pupils', frames: [{ transform: 'scale(1)' }, { transform: 'scale(0.55)', offset: 0.2 }, { transform: 'scale(0.55)', offset: 0.7 }, { transform: 'scale(1)' }] },
    ],
  },
  gloat: {
    duration: 1500,
    then: 'idle',
    tracks: [
      {
        part: 'body',
        easing: EASE.out,
        frames: [
          { transform: 'translateY(0)' },
          { transform: 'translateY(-16px)', offset: 0.2 },
          { transform: 'translateY(0) scale(1.05,0.95)', offset: 0.38 },
          { transform: 'translateY(-11px)', offset: 0.58 },
          { transform: 'translateY(0) scale(1.04,0.96)', offset: 0.76 },
          { transform: 'translateY(0)' },
        ],
      },
      { part: 'wingL', frames: [{ transform: 'rotate(0)' }, { transform: 'rotate(45deg)', offset: 0.2 }, { transform: 'rotate(0)', offset: 0.38 }, { transform: 'rotate(45deg)', offset: 0.58 }, { transform: 'rotate(0)', offset: 0.76 }] },
      { part: 'wingR', frames: [{ transform: 'rotate(0)' }, { transform: 'rotate(-45deg)', offset: 0.2 }, { transform: 'rotate(0)', offset: 0.38 }, { transform: 'rotate(-45deg)', offset: 0.58 }, { transform: 'rotate(0)', offset: 0.76 }] },
      { part: 'lids', frames: [{ transform: 'scaleY(0)' }, { transform: 'scaleY(0.55)', offset: 0.15 }, { transform: 'scaleY(0.55)', offset: 0.85 }, { transform: 'scaleY(0)' }] },
      { part: 'beak', frames: [{ transform: 'scaleY(1)' }, { transform: 'scaleY(1.35)', offset: 0.2 }, { transform: 'scaleY(1)', offset: 0.4 }, { transform: 'scaleY(1.35)', offset: 0.6 }, { transform: 'scaleY(1)' }] },
    ],
  },
  defeated: {
    duration: 1800,
    easing: EASE.inOut,
    tracks: [
      { part: 'head', frames: [{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg)', offset: 0.15 }, { transform: 'rotate(18deg) translateY(6px)' }] },
      { part: 'body', frames: [{ transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(10px) scale(1.04,0.94)' }] },
      { part: 'lids', frames: [{ transform: 'scaleY(0)' }, { transform: 'scaleY(0)', offset: 0.4 }, { transform: 'scaleY(0.85)' }] },
      { part: 'brows', frames: [{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(4px)' }] },
      { part: 'wingL', frames: [{ transform: 'rotate(0)' }, { transform: 'rotate(18deg)' }] },
      { part: 'wingR', frames: [{ transform: 'rotate(0)' }, { transform: 'rotate(-18deg)' }] },
      {
        part: 'hat',
        easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)',
        frames: [
          { transform: 'translate(0,0) rotate(0)', opacity: 1 },
          { transform: 'translate(-6px,-14px) rotate(-15deg)', opacity: 1, offset: 0.25 },
          { transform: 'translate(70px,150px) rotate(110deg)', opacity: 0 },
        ],
      },
    ],
  },
};

const pivot = (origin: string): React.CSSProperties => ({ transformBox: 'fill-box', transformOrigin: origin });

/** Professor Hoot, the Bronze boss, drawn in ink with named parts. */
export default function Hoot({ mood = 'idle', size = 200, onPlayer }: { mood?: BossMood; size?: number; onPlayer?: (p: Player) => void }) {
  const ref = useRef<SVGSVGElement>(null);
  const player = useRef<Player | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    player.current = new Player(ref.current, HOOT_RIG);
    onPlayer?.(player.current);
    return () => player.current?.stop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    void player.current?.play(mood);
  }, [mood]);

  const line = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  return (
    <svg ref={ref} viewBox="0 0 200 230" width={size} height={(size * 230) / 200} className="rig rig-hoot" aria-label="Professor Hoot">
      <ellipse cx="100" cy="219" rx="58" ry="7" fill="#000" opacity="0.28" />
      {/* branch */}
      <path d="M14 204 C60 196 140 200 188 194" fill="none" stroke="#5a3a22" strokeWidth="10" strokeLinecap="round" />
      <path d="M14 204 C60 196 140 200 188 194" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      <path d="M150 198 l14 -12" stroke="#5a3a22" strokeWidth="5" strokeLinecap="round" />

      <g data-part="body" style={pivot('50% 100%')}>
        {/* wings behind the body */}
        <path data-part="wingL" style={pivot('85% 8%')} d="M58 110 C28 124 24 172 46 194 C58 176 68 150 66 116Z" fill={DARK} {...line} />
        <path data-part="wingR" style={pivot('15% 8%')} d="M142 110 C172 124 176 172 154 194 C142 176 132 150 134 116Z" fill={DARK} {...line} />
        <path d="M100 76 C150 76 162 130 156 160 C150 194 126 206 100 206 C74 206 50 194 44 160 C38 130 50 76 100 76Z" fill={FEATHER} {...line} />
        <path d="M100 114 C130 114 138 152 132 176 C126 196 112 202 100 202 C88 202 74 196 68 176 C62 152 70 114 100 114Z" fill={CREAM} stroke={INK} strokeWidth="2" />
        {/* belly feathers */}
        <g fill="none" stroke="#b98a5e" strokeWidth="2.2" strokeLinecap="round">
          <path d="M84 134 l6 6 l6 -6 M104 134 l6 6 l6 -6" />
          <path d="M76 152 l6 6 l6 -6 M94 152 l6 6 l6 -6 M112 152 l6 6 l6 -6" />
          <path d="M84 170 l6 6 l6 -6 M104 170 l6 6 l6 -6" />
          <path d="M94 186 l6 6 l6 -6" />
        </g>
        {/* feet */}
        <g fill={GOLD} {...line} strokeWidth="2">
          <path d="M80 198 l-6 10 M86 199 l0 11 M92 198 l6 10" />
          <path d="M108 198 l-6 10 M114 199 l0 11 M120 198 l6 10" />
        </g>

        <g data-part="head" style={pivot('50% 88%')}>
          <path d="M54 42 L44 10 L74 32Z" fill={DARK} {...line} />
          <path d="M146 42 L156 10 L126 32Z" fill={DARK} {...line} />
          <path d="M100 24 C142 24 160 50 158 80 C156 106 132 120 100 120 C68 120 44 106 42 80 C40 50 58 24 100 24Z" fill={FEATHER} {...line} />
          <ellipse cx="77" cy="74" rx="26" ry="25" fill={FACE} />
          <ellipse cx="123" cy="74" rx="26" ry="25" fill={FACE} />
          <circle cx="77" cy="74" r="15" fill="#fdf6e3" stroke={INK} strokeWidth="2" />
          <circle cx="123" cy="74" r="15" fill="#fdf6e3" stroke={INK} strokeWidth="2" />
          <g data-part="pupils" style={pivot('50% 50%')}>
            <circle cx="79" cy="75" r="7.5" fill={INK} />
            <circle cx="125" cy="75" r="7.5" fill={INK} />
            <circle cx="82" cy="72" r="2.2" fill="#fff" />
            <circle cx="128" cy="72" r="2.2" fill="#fff" />
          </g>
          {/* eyelids: closed = scaleY(1) */}
          <g data-part="lids" style={{ ...pivot('50% 0%'), transform: 'scaleY(0)' }}>
            <circle cx="77" cy="74" r="16" fill={FEATHER} stroke={INK} strokeWidth="2" />
            <circle cx="123" cy="74" r="16" fill={FEATHER} stroke={INK} strokeWidth="2" />
          </g>
          {/* spectacles */}
          <g fill="none" stroke={GOLD} strokeWidth="3">
            <circle cx="77" cy="74" r="19" />
            <circle cx="123" cy="74" r="19" />
            <path d="M96 72 Q100 68 104 72" />
          </g>
          <g data-part="brows" style={pivot('50% 50%')} fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round">
            <path d="M58 48 Q76 38 94 50" />
            <path d="M106 50 Q124 38 142 48" />
          </g>
          <path data-part="beak" style={pivot('50% 0%')} d="M100 84 L90 95 L100 112 L110 95Z" fill="#e8a33c" {...line} strokeWidth="2.5" />

          <g data-part="hat" style={pivot('50% 50%')}>
            <path d="M76 30 L124 30 L122 42 Q100 50 78 42Z" fill="#2c2a48" {...line} strokeWidth="2.5" />
            <path d="M54 28 L100 10 L146 28 L100 44Z" fill="#22203a" {...line} strokeWidth="2.5" />
            <g data-part="tassel" style={pivot('0% 0%')}>
              <path d="M100 27 L136 31 L137 52" fill="none" stroke={GOLD} strokeWidth="2.5" strokeLinecap="round" />
              <path d="M133 50 L137 62 L141 50Z" fill={GOLD} stroke={INK} strokeWidth="1.5" />
            </g>
            <circle cx="100" cy="27" r="3" fill={GOLD} />
          </g>
        </g>
      </g>
    </svg>
  );
}
