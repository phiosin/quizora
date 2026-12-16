import { useEffect, useRef } from 'react';
import { alongPath, EASE } from '../../lib/anim';
import { sfx } from '../../lib/sound';
import { AVATARS, type AvatarId } from '../rigs/avatars';

/**
 * Bronze: the Old Barn. Every game is one real move in a plan to reach Grimhoot's hayloft:
 * through the farm gate, up the hay bales, onto the chicken coop, along the apple tree, across the barn roof,
 * and in through the hayloft window.
 */
export const BARN_STOPS = [
  { x: 316, y: 534, name: 'Farm gate', line: 'The farm gate creaks open. Somewhere above, something is watching.', lx: 316, ly: 556 },
  { x: 156, y: 452, name: 'Hay bales', line: 'Up the hay bales. The scarecrow’s head turns… or did it?', lx: 196, ly: 444 },
  { x: 64, y: 371, name: 'Chicken coop', line: 'Onto the coop roof. Quiet. Don’t wake the hens.', lx: 64, ly: 352 },
  { x: 160, y: 300, name: 'Apple tree', line: 'Along the old apple branch. It bends under you…', lx: 116, ly: 240 },
  { x: 208, y: 186, name: 'Barn roof', line: 'Across the barn roof. The weathervane screeches in the wind.', lx: 178, ly: 166 },
  { x: 254, y: 244, name: 'Hayloft', line: 'The hayloft window. Two yellow eyes open in the dark.', lx: 300, ly: 262 },
];
export const BARN_GAMES = BARN_STOPS.length - 2; // camps between the gate and the hayloft

const arc = (a: (typeof BARN_STOPS)[number], b: (typeof BARN_STOPS)[number]) => {
  const cx = (a.x + b.x) / 2;
  const cy = Math.min(a.y, b.y) - 46;
  return `M${a.x} ${a.y} Q${cx} ${cy} ${b.x} ${b.y}`;
};

const INK = '#120d1f';

export default function BarnTrail({
  reached,
  avatar,
  bossHere,
  onArrive,
}: {
  /** 0 = at the gate, BARN_STOPS.length − 1 = at the hayloft. Moves (one hop at a time) when it changes. */
  reached: number;
  avatar: AvatarId;
  /** The boss is at the window (eyes lit brighter). */
  bossHere?: boolean;
  onArrive?: (stop: number) => void;
}) {
  const segs = useRef<(SVGPathElement | null)[]>([]);
  const who = useRef<SVGGElement>(null);
  const squash = useRef<SVGGElement>(null);
  const at = useRef(reached);
  const busy = useRef(Promise.resolve());

  useEffect(() => {
    const s = BARN_STOPS[reached];
    who.current?.setAttribute('transform', `translate(${s.x} ${s.y})`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const target = reached;
    const up0 = target > at.current;
    busy.current = busy.current.then(async () => {
      while (at.current !== target && who.current) {
        const up = target > at.current;
        const seg = up ? at.current : at.current - 1;
        const path = segs.current[seg];
        if (!path) break;
        const falling = !up;
        // crouch, jump, land
        squash.current?.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.25,0.75)' }, { transform: 'scale(0.85,1.2)' }], { duration: 180, easing: EASE.out });
        if (falling) sfx.wrong();
        else sfx.step();
        await alongPath(who.current, path, up ? 0 : 1, up ? 1 : 0, falling ? 650 : 800);
        squash.current?.animate([{ transform: 'scale(1.3,0.7)' }, { transform: 'scale(0.95,1.08)' }, { transform: 'scale(1,1)' }], { duration: 260, easing: EASE.back });
        at.current += up ? 1 : -1;
      }
      if (at.current === target) {
        if (up0) stopEvent(target);
        onArrive?.(target);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reached]);

  const svg = useRef<SVGSVGElement>(null);
  /** Something happens at every stop: the scarecrow turns, the hens burst out, an apple drops, the vane spins. */
  const stopEvent = (i: number) => {
    const q = (c: string) => svg.current?.querySelector<SVGElement>(c);
    const o = { duration: 900, easing: EASE.out };
    if (i === 1) {
      sfx.rustle();
      q('.ev-scarecrow-head')?.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-28deg) translateX(-3px)', offset: 0.3 }, { transform: 'rotate(-28deg) translateX(-3px)', offset: 0.75 }, { transform: 'rotate(0)' }], { duration: 1800, easing: EASE.inOut });
    } else if (i === 2) {
      sfx.cluck();
      q('.ev-hens')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(2.2)' }, { transform: 'scale(1)' }], o);
      q('.ev-feathers')?.animate(
        [{ opacity: 1, transform: 'translate(0,0) rotate(0)' }, { opacity: 0, transform: 'translate(10px,-40px) rotate(120deg)' }],
        { duration: 1200, easing: EASE.out },
      );
    } else if (i === 3) {
      sfx.rustle();
      q('.ev-branch')?.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(0)' }], { duration: 900, easing: EASE.out });
      q('.ev-apple')?.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(0)', offset: 0.2 }, { transform: 'translateY(182px)', easing: 'cubic-bezier(0.5,0,1,0.6)', offset: 0.75 }, { transform: 'translateY(176px)', offset: 0.87 }, { transform: 'translateY(182px)' }], { duration: 1400, fill: 'forwards' });
    } else if (i === 4) {
      sfx.creak();
      q('.ev-vane')?.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(380deg)' }, { transform: 'rotate(340deg)' }, { transform: 'rotate(360deg)' }], { duration: 1600, easing: EASE.out });
    }
  };

  const A = AVATARS.find((a) => a.id === avatar)!.Draw;

  return (
    <svg ref={svg} viewBox="0 0 360 570" className="trail-svg" aria-label="The Old Barn">
      <defs>
        <radialGradient id="barn-moon" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f5e7c4" stopOpacity="0.35" />
          <stop offset="1" stopColor="#f5e7c4" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="barn-window" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffb020" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffb020" stopOpacity="0" />
        </radialGradient>
        <filter id="barn-glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* sky */}
      <circle cx="60" cy="70" r="60" fill="url(#barn-moon)" />
      <circle cx="60" cy="70" r="24" fill="#f2e3bd" />
      <circle cx="52" cy="64" r="4" fill="#d9c898" />
      <circle cx="68" cy="78" r="3" fill="#d9c898" />
      <path d="M20 96 Q40 84 64 94 Q84 86 104 96 Q80 104 20 96Z" fill="#2b2550" opacity="0.9" />
      {/* bats */}
      <g className="trail-bats" fill={INK}>
        <path d="M130 60 q6 -6 10 0 q4 -6 10 0 q-6 -2 -10 4 q-4 -6 -10 -4z" />
        <path d="M300 84 q5 -5 8 0 q3 -5 8 0 q-5 -2 -8 3 q-3 -5 -8 -3z" />
      </g>

      {/* far fields */}
      <path d="M0 470 Q120 440 220 462 Q300 476 360 456 L360 570 L0 570Z" fill="#17231f" />

      {/* the barn */}
      <path d="M176 512 L176 262 L190 206 L254 168 L318 206 L332 262 L332 512Z" fill="#5c1d24" {...{ stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' }} />
      <g stroke="#3e1218" strokeWidth="2">
        {[196, 216, 236, 256, 276, 296, 316].map((x) => (
          <path key={x} d={`M${x} ${x < 254 ? 262 - ((x - 190) * 56) / 64 + 8 : 262 - ((318 - x) * 56) / 64 + 8} L${x} 512`} />
        ))}
      </g>
      <path d="M168 268 L186 200 L254 158 L322 200 L340 268" fill="none" stroke="#2a1a22" strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M168 268 L186 200 L254 158 L322 200 L340 268" fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      {/* doors */}
      <path d="M208 512 L208 418 L300 418 L300 512" fill="#4a161c" stroke={INK} strokeWidth="3" />
      <path d="M208 418 L254 512 M254 418 L208 512 M254 418 L300 512 M300 418 L254 512 M254 418 L254 512" stroke="#e9dcc4" strokeWidth="3" opacity="0.8" />
      <path d="M200 414 L308 414" stroke="#e9dcc4" strokeWidth="4" opacity="0.8" />
      {/* hayloft window: where the boss lives */}
      <circle cx="254" cy="222" r="46" fill="url(#barn-window)" className={bossHere ? 'trail-window hot' : 'trail-window'} />
      <path d="M232 244 L232 200 L276 200 L276 244Z" fill="#0c0810" stroke={INK} strokeWidth="3" />
      <path d="M232 200 L276 200 L276 244" fill="none" stroke="#e9dcc4" strokeWidth="2.5" opacity="0.8" />
      <path d="M276 200 L292 206 L292 250 L276 244Z" fill="#4a161c" stroke={INK} strokeWidth="2" />
      <path d="M234 244 l4 -6 l3 6 l4 -7 l3 7 l4 -5 l3 5 l5 -6 l3 6 l5 -5 l3 5" fill="none" stroke="#c9a24a" strokeWidth="2" />
      <g className={`trail-eyes ${bossHere ? 'hot' : ''}`} filter="url(#barn-glow)">
        <path d="M242 220 Q248 214 253 222 Q247 224 242 220Z" fill="#ffb020" />
        <path d="M266 220 Q260 214 255 222 Q261 224 266 220Z" fill="#ffb020" />
      </g>
      {/* weathervane */}
      <path d="M254 158 L254 120" stroke={INK} strokeWidth="2.5" />
      <path d="M240 132 L268 132 M254 120 L254 144" stroke={INK} strokeWidth="1.5" />
 <path className="trail-vane ev-vane" d="M246 118 q4 -10 12 -8 l2 -4 l2 5 q6 2 4 7 l-6 0 l-2 4 l-2 -4z" fill={INK} />

      {/* apple tree */}
      <path d="M126 470 C130 420 122 380 132 330 L140 330 C134 380 142 420 140 470Z" fill="#3a2618" stroke={INK} strokeWidth="2.5" />
      <g className="ev-branch" style={{ transformBox: 'fill-box', transformOrigin: '0% 100%' }}>
        <path d="M136 342 C150 326 164 312 186 300" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
        <path d="M136 342 C150 326 164 312 186 300" fill="none" stroke="#3a2618" strokeWidth="5" strokeLinecap="round" />
      </g>
      <g fill="#1d3a2a" stroke={INK} strokeWidth="2.5">
        <circle cx="98" cy="282" r="36" />
        <circle cx="140" cy="262" r="40" />
        <circle cx="116" cy="230" r="34" />
      </g>
      <g fill="#b8323a">
        <circle cx="94" cy="270" r="4" />
        <circle cx="146" cy="244" r="4" />
        <circle className="ev-apple" cx="122" cy="286" r="4" />
        <circle cx="112" cy="222" r="3.5" />
      </g>

      {/* chicken coop */}
      <path d="M24 466 L24 410 L104 410 L104 466" fill="#6e5a3a" stroke={INK} strokeWidth="2.5" />
      <path d="M24 424 L104 424 M24 438 L104 438 M24 452 L104 452" stroke="#4e3e26" strokeWidth="1.5" />
      <path d="M12 414 L64 372 L116 414Z" fill="#3a2c3e" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M52 466 L52 440 Q64 428 76 440 L76 466Z" fill="#0c0810" stroke={INK} strokeWidth="2" />
      <g className="ev-feathers" fill="#f4efe6" stroke={INK} strokeWidth="0.8" opacity="0">
        <ellipse cx="56" cy="444" rx="4" ry="2" />
        <ellipse cx="66" cy="440" rx="4" ry="2" />
        <ellipse cx="74" cy="446" rx="4" ry="2" />
      </g>
      <g className="ev-hens" fill="#ffe9a8" style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}>
        <circle cx="59" cy="450" r="1.5" />
        <circle cx="64" cy="450" r="1.5" />
        <circle cx="68" cy="456" r="1.3" />
        <circle cx="72" cy="456" r="1.3" />
      </g>
      <path d="M76 466 L96 488" stroke="#6e5a3a" strokeWidth="5" />

      {/* hay bales + scarecrow */}
      <g fill="#c99a3a" stroke={INK} strokeWidth="2.5">
        <rect x="118" y="474" width="40" height="38" rx="5" />
        <rect x="158" y="474" width="40" height="38" rx="5" />
        <rect x="136" y="452" width="42" height="24" rx="5" />
      </g>
      <path d="M124 486 L152 486 M164 486 L192 486 M142 464 L172 464" stroke="#8a6620" strokeWidth="2" />
      <g className="trail-scarecrow">
        <path d="M220 520 L220 462 M200 478 L240 478" stroke="#5a3a22" strokeWidth="4" />
        <path d="M206 476 L234 476 L230 500 L210 500Z" fill="#6a3a5a" stroke={INK} strokeWidth="2" />
        <g className="ev-scarecrow-head" style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}>
          <circle cx="220" cy="458" r="10" fill="#d9c28a" stroke={INK} strokeWidth="2" />
          <path d="M206 452 L234 452 L226 438 L214 438Z" fill="#2a1a22" stroke={INK} strokeWidth="2" />
          <path d="M215 457 l3 2 M225 457 l-3 2 M215 463 q5 3 10 0" stroke={INK} strokeWidth="1.5" fill="none" />
        </g>
      </g>

      {/* fence + gate */}
      <g stroke={INK} strokeWidth="2" fill="#6b5236">
        {[8, 60, 112, 164, 216, 268].map((x) => (
          <rect key={x} x={x} y="514" width="8" height="38" />
        ))}
        <rect x="0" y="522" width="290" height="6" />
        <rect x="0" y="538" width="290" height="6" />
        <rect x="340" y="510" width="9" height="44" />
      </g>
      <g className="trail-gate">
        <path d="M296 516 L334 512 L334 550 L296 550Z M296 550 L334 512" fill="none" stroke="#8a6c48" strokeWidth="5" />
      </g>
      <path d="M0 552 Q180 546 360 554 L360 570 L0 570Z" fill="#101a16" />

      {/* route: dotted jumps, the walked ones in gold */}
      {BARN_STOPS.slice(1).map((b, i) => (
        <path
          key={i}
          ref={(el) => {
            segs.current[i] = el;
          }}
          d={arc(BARN_STOPS[i], b)}
          fill="none"
          stroke={i < reached ? '#e8b64c' : '#ffffff40'}
          strokeWidth="2.5"
          strokeDasharray="1 7"
          strokeLinecap="round"
          className="trail-route"
        />
      ))}
      {/* stops */}
      {BARN_STOPS.map((s, i) => {
        const state = i < reached ? 'done' : i === reached ? 'here' : 'next';
        const last = i === BARN_STOPS.length - 1;
        return (
          <g key={i} className={`trail-stop ${state} ${last ? 'boss' : ''}`}>
            <ellipse cx={s.x} cy={s.y + 2} rx="13" ry="4.5" fill={state === 'done' ? '#e8b64c' : last ? '#ffb02055' : '#ffffff30'} stroke={INK} strokeWidth="1.5" />
            <text x={s.lx} y={s.ly} textAnchor="middle" className="trail-label">
              {i > 0 && !last ? `${i}. ` : ''}
              {s.name}
            </text>
          </g>
        );
      })}

      {/* the climber */}
      <g ref={who}>
        <g ref={squash} style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}>
          <A />
        </g>
      </g>
    </svg>
  );
}
