import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { alongPath, EASE, inkIn, reducedMotion } from '../lib/anim';
import { sfx } from '../lib/sound';
import Hoot, { type BossMood } from './rigs/Hoot';

/** The climb to the boss: a winding trail up a mountain, games as camps, the boss on the summit. */
const TRAIL = 'M70 452 C150 452 250 440 262 404 C274 366 120 372 104 334 C88 296 250 300 262 258 C272 220 140 224 132 186 C126 156 190 150 196 128';

export default function Mountain({
  stops,
  reached,
  boss = 'idle',
  onArrive,
}: {
  /** Camps on the way (games), the summit not included. */
  stops: number;
  /** How many camps you have passed (0 = at the foot). Animates when it grows. */
  reached: number;
  boss?: BossMood;
  onArrive?: () => void;
}) {
  const path = useRef<SVGPathElement>(null);
  const ink = useRef<SVGPathElement>(null);
  const climber = useRef<SVGGElement>(null);
  const [pts, setPts] = useState<{ x: number; y: number }[]>([]);
  const shown = useRef(reached);
  const frac = (i: number) => (i <= 0 ? 0 : Math.min(1, i / (stops + 1)));

  // Camp positions along the trail
  useLayoutEffect(() => {
    const p = path.current;
    if (!p) return;
    const len = p.getTotalLength();
    setPts(Array.from({ length: stops + 2 }, (_, i) => p.getPointAtLength(len * frac(i))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stops]);

  // Ink the trail on, then place the climber
  useEffect(() => {
    if (!ink.current || !path.current || !climber.current) return;
    inkIn(ink.current, 1400);
    const pt = path.current.getPointAtLength(path.current.getTotalLength() * frac(reached));
    climber.current.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Climb when `reached` grows
  useEffect(() => {
    if (!path.current || !climber.current || reached === shown.current) return;
    const from = frac(shown.current);
    shown.current = reached;
    sfx.step();
    const hop = climber.current.querySelector('.mt-hop');
    hop?.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }], { duration: 300, iterations: 4, easing: EASE.out });
    void alongPath(climber.current, path.current, from, frac(reached), 1300).then(() => {
      if (reached > stops) sfx.bossAppear();
      else sfx.star();
      onArrive?.();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reached]);

  return (
    <div className="mountain">
      <svg viewBox="0 0 360 480" className="mt-svg" aria-hidden>
        <defs>
          <linearGradient id="mt-rock" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a3f7a" />
            <stop offset="1" stopColor="#241d45" />
          </linearGradient>
          <linearGradient id="mt-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2e2856" />
            <stop offset="1" stopColor="#1a1535" />
          </linearGradient>
          <radialGradient id="mt-glow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffd77a" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffd77a" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* moon */}
        <circle cx="300" cy="60" r="22" fill="#f5e7c4" opacity="0.9" />
        <circle cx="309" cy="54" r="20" fill="#1c1838" opacity="0.85" />
        {/* far ridges */}
        <path className="mt-far" d="M0 300 L50 230 L90 262 L150 190 L210 250 L250 214 L310 268 L360 220 L360 480 L0 480Z" fill="url(#mt-far)" />
        {/* the mountain */}
        <path d="M-10 480 L40 420 L80 380 L120 300 L150 230 L175 150 L196 96 L218 140 L250 210 L290 300 L330 390 L370 480Z" fill="url(#mt-rock)" stroke="#120f26" strokeWidth="3" strokeLinejoin="round" />
        {/* rock strokes, drawn by hand */}
        <g fill="none" stroke="#120f26" strokeWidth="2" strokeLinecap="round" opacity="0.55">
          <path d="M196 96 L190 140 L200 170" />
          <path d="M150 230 L170 260 L160 300" />
          <path d="M250 210 L236 250 L246 280" />
          <path d="M120 300 L140 330" />
          <path d="M290 300 L276 340 L290 370" />
          <path d="M80 380 L100 410" />
        </g>
        {/* snow cap */}
        <path d="M175 150 L196 96 L218 140 L206 134 L198 146 L188 136 Z" fill="#eae6ff" stroke="#120f26" strokeWidth="2.5" strokeLinejoin="round" />
        {/* pines at the foot */}
        <g fill="#16302c" stroke="#0c1a18" strokeWidth="1.5">
          {[
            [20, 470],
            [36, 462],
            [312, 468],
            [330, 458],
            [346, 470],
          ].map(([x, y], i) => (
            <path key={i} d={`M${x} ${y} l-9 0 l9 -26 l9 26z`} />
          ))}
        </g>
        {/* the trail: a faint full line, the inked part walked */}
        <path ref={path} d={TRAIL} fill="none" stroke="#ffffff22" strokeWidth="5" strokeDasharray="2 9" strokeLinecap="round" />
        <path ref={ink} d={TRAIL} fill="none" stroke="#e8b64c55" strokeWidth="2" strokeLinecap="round" />
        {/* summit glow */}
        <circle cx="196" cy="96" r="70" fill="url(#mt-glow)" className={boss === 'idle' ? 'mt-pulse' : ''} />
        {/* camps */}
        {pts.slice(1, stops + 1).map((p, i) => {
          const done = i + 1 <= reached;
          return (
            <g key={i} transform={`translate(${p.x} ${p.y})`} className={`mt-camp ${done ? 'done' : ''}`}>
              <path d="M-11 4 L0 -13 L11 4Z" fill={done ? '#e8b64c' : '#2d2752'} stroke="#120f26" strokeWidth="2" strokeLinejoin="round" />
              <path d="M-3 4 L0 -3 L3 4" fill="#120f26" />
              {done && <path d="M0 -13 L0 -24 L9 -21 L0 -18" fill="#2de2c1" stroke="#120f26" strokeWidth="1.5" />}
            </g>
          );
        })}
        {/* the climber */}
        <g ref={climber}>
          <g className="mt-hop">
            <circle r="9" fill="#2de2c1" stroke="#120f26" strokeWidth="2.5" />
            <circle cx="-3" cy="-2" r="1.6" fill="#120f26" />
            <circle cx="3" cy="-2" r="1.6" fill="#120f26" />
            <path d="M-3 3 Q0 5 3 3" stroke="#120f26" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          </g>
        </g>
      </svg>
      <div className={`mt-boss ${reached > stops ? 'here' : ''}`} style={reducedMotion() ? undefined : {}}>
        <Hoot size={92} mood={boss} />
      </div>
    </div>
  );
}
