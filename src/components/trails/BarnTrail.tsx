import { useState } from 'react';
import { EASE } from '../../lib/anim';
import { sfx } from '../../lib/sound';
import type { AvatarId } from '../rigs/avatars';
import Trail, { Cloud, fb, Stars, type Stop } from './Trail';

/**
 * Bronze: the Old Barn. Every game is one real move in a plan to reach Grimhoot's hayloft, and every move takes
 * you further back into the picture: through the open farm gate (front), up the round hay bales, onto the side of
 * the chicken coop roof, along the apple tree's branch, onto the barn roof (far back) and in through the hayloft
 * window. Layers, back to front: sky, clouds, mountains, forest, fields, barn and silo, tree, coop, bales, fence.
 */
export const BARN_STOPS: Stop[] = [
  { x: 310, y: 560, s: 1, name: 'Farm gate', line: 'The farm gate creaks open. Somewhere above, something is watching.', lx: 252, ly: 586 },
  { x: 141, y: 457, s: 0.92, name: 'Hay bales', line: 'Up the hay bales. The scarecrow’s head turns… or did it?', lx: 76, ly: 470 },
  { x: 93, y: 398, s: 0.85, name: 'Chicken coop', line: 'Onto the side of the coop roof. Quiet. Don’t wake the hens.', lx: 40, ly: 372 },
  { x: 166, y: 341, s: 0.78, name: 'Apple tree', line: 'Along the old apple branch. It bends under you…', lx: 124, ly: 240 },
  { x: 178, y: 218, s: 0.72, name: 'Barn roof', line: 'Across the barn roof. The weathervane screeches in the wind.', lx: 150, ly: 200 },
  { x: 219, y: 260, s: 0.72, name: 'Hayloft', line: 'The hayloft window. Two yellow eyes open in the dark.', lx: 288, ly: 270 },
];
export const BARN_GAMES = BARN_STOPS.length - 2; // moves between the gate and the hayloft

const INK = '#120d1f';

/** A round hay bale lying on its side: the round face towards you, a little depth behind it. */
function Bale({ x, y, r = 20 }: { x: number; y: number; r?: number }) {
  const dx = 10,
    dy = -6;
  return (
    <g>
      <path d={`M${x} ${y - r} L${x + dx} ${y + dy - r} A ${r} ${r} 0 0 1 ${x + dx} ${y + dy + r} L${x} ${y + r}Z`} fill="#9c6f24" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d={`M${x + 3} ${y - r + 1} L${x + dx + 3} ${y + dy - r + 1} M${x + 6} ${y + r - 2} L${x + dx + 6} ${y + dy + r - 2}`} stroke="#7a5418" strokeWidth="1.2" />
      <circle cx={x} cy={y} r={r} fill="#d9a845" stroke={INK} strokeWidth="2" />
      <path
        d={`M${x} ${y} m-${r * 0.15} 0 a ${r * 0.15} ${r * 0.15} 0 1 1 ${r * 0.3} 0 a ${r * 0.35} ${r * 0.35} 0 1 1 -${r * 0.7} 0 a ${r * 0.55} ${r * 0.55} 0 1 1 ${r * 1.1} 0 a ${r * 0.75} ${r * 0.75} 0 1 1 -${r * 1.5} 0`}
        fill="none"
        stroke="#a87a2a"
        strokeWidth="1.4"
      />
      <path d={`M${x - r * 0.6} ${y - r * 0.55} A ${r * 0.85} ${r * 0.85} 0 0 1 ${x + r * 0.2} ${y - r * 0.82}`} stroke="#f2d27a" strokeWidth="2" fill="none" opacity="0.8" />
    </g>
  );
}

/** A treeline of pines, deterministic. */
const PINES = Array.from({ length: 34 }, (_, i) => ({ x: i * 11 - 4, h: 16 + ((i * 37) % 13) + ((i * 11) % 5) }));

/** Something happens at every stop: the scarecrow turns, the hens burst out, an apple drops, the vane spins. */
function barnEvent(i: number, q: (sel: string) => SVGElement | null | undefined) {
    if (i === 1) {
      sfx.rustle();
      q('.ev-scarecrow-head')?.animate(
        [{ transform: 'rotate(0)' }, { transform: 'rotate(-28deg) translateX(-3px)', offset: 0.3 }, { transform: 'rotate(-28deg) translateX(-3px)', offset: 0.75 }, { transform: 'rotate(0)' }],
        { duration: 1800, easing: EASE.inOut },
      );
    } else if (i === 2) {
      sfx.hens();
      q('.ev-hens')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(2.2)' }, { transform: 'scale(1)' }], { duration: 900, easing: EASE.out });
      q('.ev-feathers')?.animate([{ opacity: 1, transform: 'translate(0,0) rotate(0)' }, { opacity: 0, transform: 'translate(10px,-40px) rotate(120deg)' }], { duration: 1200, easing: EASE.out });
    } else if (i === 3) {
      sfx.rustle();
      q('.ev-branch')?.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(0)' }], { duration: 900, easing: EASE.out });
      q('.ev-apple')?.animate(
        [
          { transform: 'translateY(0)' },
          { transform: 'translateY(0)', offset: 0.2 },
          { transform: 'translateY(128px)', easing: 'cubic-bezier(0.5,0,1,0.6)', offset: 0.75 },
          { transform: 'translateY(122px)', offset: 0.87 },
          { transform: 'translateY(128px)' },
        ],
        { duration: 1400, fill: 'forwards' },
      );
    } else if (i === 4) {
      sfx.creak();
      q('.ev-vane')?.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(380deg)' }, { transform: 'rotate(340deg)' }, { transform: 'rotate(360deg)' }], { duration: 1600, easing: EASE.out });
    }
  }

const OPEN = 'skewY(-38deg) scaleX(0.39)';
/** The start: you walk up to the closed farm gate, it creaks open, you hop through. */
const BARN_INTRO = {
  walk: 'M400 600 L340 590 L300 588',
  hop: 'M300 588 Q304 566 310 560',
  act: async (q: (sel: string) => SVGElement | null | undefined) => {
    const g = q('.ev-gate');
    if (!g) return;
    g.style.transform = 'none';
    await new Promise((r) => setTimeout(r, 250));
    sfx.creak();
    window.setTimeout(sfx.creak, 450);
    await g.animate([{ transform: 'none' }, { transform: 'skewY(-10deg) scaleX(0.85)', offset: 0.25 }, { transform: 'skewY(-30deg) scaleX(0.5)', offset: 0.75 }, { transform: OPEN }], { duration: 1300, easing: 'cubic-bezier(0.4,0,0.3,1)' }).finished;
    g.style.transform = OPEN;
    await new Promise((r) => setTimeout(r, 200));
  },
};

export default function BarnTrail({ reached, avatar, bossHere, onArrive }: { reached: number; avatar: AvatarId; bossHere?: boolean; onArrive?: (stop: number) => void }) {
  // the gate starts closed when you start at it (the intro opens it)
  const [closed0] = useState(reached === 0);
  return (
    <Trail
      stops={BARN_STOPS}
      reached={reached}
      avatar={avatar}
      label="The Old Barn"
      onEvent={barnEvent}
      intro={BARN_INTRO}
      onArrive={onArrive}
      scene={
        <>
          <defs>
        <radialGradient id="barn-moon" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f5e7c4" stopOpacity="0.35" />
          <stop offset="1" stopColor="#f5e7c4" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="barn-window" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffb020" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffb020" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="barn-mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2a4a" stopOpacity="0" />
          <stop offset="0.6" stopColor="#2a2a4a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#2a2a4a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="barn-field" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a2824" />
          <stop offset="1" stopColor="#223a2c" />
        </linearGradient>
        <filter id="barn-glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id="barn-front">
          <path d="M158 334 L158 262 L172 232 L235 198 L298 232 L312 262 L312 334Z" />
        </clipPath>
      </defs>
      {/* ---------- sky ---------- */}
      <Stars pts={[[120, 40], [180, 24], [240, 60], [300, 30], [330, 110], [20, 140], [200, 110], [150, 150], [270, 140], [96, 116]]} />
      <circle cx="62" cy="68" r="60" fill="url(#barn-moon)" />
      <circle cx="62" cy="68" r="22" fill="#f2e3bd" />
      <circle cx="54" cy="62" r="4" fill="#d9c898" />
      <circle cx="69" cy="76" r="3" fill="#d9c898" />
      <Cloud x={40} y={96} s={1.2} cls="trail-cloud c1" />
      <Cloud x={200} y={70} s={0.9} o={0.7} cls="trail-cloud c2" />
      <Cloud x={310} y={150} s={1.1} o={0.75} cls="trail-cloud c3" />
      <Cloud x={130} y={170} s={0.7} o={0.6} cls="trail-cloud c4" />
      <g className="trail-bats" fill={INK}>
        <path d="M150 104 q5 -5 8 0 q3 -5 8 0 q-5 -2 -8 3 q-3 -5 -8 -3z" />
        <path d="M282 92 q4 -4 7 0 q3 -4 7 0 q-4 -2 -7 3 q-3 -5 -7 -3z" />
      </g>

      {/* ---------- far back: mountains, forest, fields ---------- */}
      <path d="M0 262 L40 232 L76 248 L130 196 L170 224 L214 190 L262 230 L300 204 L360 236 L360 340 L0 340Z" fill="#2a2452" opacity="0.8" />
      <path d="M130 196 L120 208 L128 210 L136 203 L144 209Z M214 190 L203 202 L211 204 L219 197 L226 203Z M300 204 L291 214 L299 216 L306 210 L312 214Z" fill="#6a6496" opacity="0.8" />
      <path d="M0 292 L34 258 L66 276 L118 214 L160 256 L196 236 L240 268 L292 222 L330 252 L360 238 L360 340 L0 340Z" fill="#322a5e" />
      <path d="M0 292 L34 258 L66 276 L118 214 L160 256 L196 236 L240 268 L292 222 L330 252 L360 238" fill="none" stroke="#5c5494" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M118 214 L102 232 L112 235 L121 226 L130 235 L138 230Z M292 222 L278 238 L289 240 L298 232 L307 239 L313 236Z M34 258 L26 266 L33 268 L38 263 L44 266Z" fill="#c9c3ea" />
      <path d="M118 214 L150 252 M292 222 L322 250 M196 236 L226 262" stroke="#261f48" strokeWidth="6" opacity="0.6" />
      <g fill="#18212e">
        {PINES.map((p, i) => (
          <path key={i} d={`M${p.x} 322 L${p.x + 6} ${322 - p.h} L${p.x + 12} 322Z`} />
        ))}
        <rect x="0" y="320" width="360" height="12" />
      </g>
      <path d="M0 330 Q90 318 180 328 Q270 338 360 324 L360 592 L0 592Z" fill="url(#barn-field)" />
      <g stroke="#2a4436" strokeWidth="1.2" fill="none" opacity="0.8">
        <path d="M0 350 Q120 340 240 352 T360 346" />
        <path d="M0 372 Q130 360 250 376 T360 368" />
        <path d="M0 398 Q140 386 260 402 T360 394" />
      </g>

      {/* ---------- the barn and silo, far back ---------- */}
      <g className="barn-far" transform="translate(-16 26) translate(235 334) scale(1.2) translate(-235 -334)">
        <path d="M318 334 L318 238 Q331 222 344 238 L344 334Z" fill="#4a4560" stroke={INK} strokeWidth="2" />
        <path d="M318 262 L344 262 M318 290 L344 290 M318 316 L344 316" stroke="#38334c" strokeWidth="1.5" />
        <path d="M158 334 L158 262 L172 232 L235 198 L298 232 L312 262 L312 334Z" fill="#5c1f27" />
        <g clipPath="url(#barn-front)" stroke="#43141b" strokeWidth="1.5">
          {Array.from({ length: 12 }, (_, i) => 166 + i * 13).map((x) => (
            <path key={x} d={`M${x} 196 L${x} 334`} />
          ))}
        </g>
        <path d="M158 334 L158 262 L172 232 L235 198 L298 232 L312 262 L312 334Z" fill="none" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M150 266 L168 229 L235 192 L302 229 L320 266" fill="none" stroke="#2a1a22" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M150 266 L168 229 L235 192 L302 229 L320 266" fill="none" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        {/* doors */}
        <path d="M206 334 L206 290 L264 290 L264 334" fill="#4a161c" stroke={INK} strokeWidth="2" />
        <path d="M206 290 L235 334 M235 290 L206 334 M235 290 L264 334 M264 290 L235 334 M235 290 L235 334" stroke="#e9dcc4" strokeWidth="2" opacity="0.75" />
        <path d="M201 287 L269 287" stroke="#e9dcc4" strokeWidth="2.5" opacity="0.75" />
        {/* hayloft: where the boss lives */}
        <circle cx="235" cy="236" r="34" fill="url(#barn-window)" className={bossHere ? 'trail-window hot' : 'trail-window'} />
        <path d="M222 251 L222 222 L248 222 L248 251Z" fill="#0c0810" stroke={INK} strokeWidth="2" />
        <path d="M222 222 L248 222 L248 251" fill="none" stroke="#e9dcc4" strokeWidth="1.8" opacity="0.8" />
        <path d="M248 222 L258 226 L258 255 L248 251Z" fill="#4a161c" stroke={INK} strokeWidth="1.5" />
        <path d="M223 251 l3 -4 l2 4 l3 -5 l2 5 l3 -4 l2 4 l3 -5 l2 5 l3 -4 l2 4" fill="none" stroke="#c9a24a" strokeWidth="1.5" />
        <g className={`trail-eyes ${bossHere ? 'hot' : ''}`} filter="url(#barn-glow)">
          <path d="M227 235 Q231 231 234 236 Q230 238 227 235Z" fill="#ffb020" />
          <path d="M243 235 Q239 231 236 236 Q240 238 243 235Z" fill="#ffb020" />
        </g>
        {/* weathervane */}
        <path d="M235 192 L235 166" stroke={INK} strokeWidth="2" />
        <path d="M226 174 L244 174" stroke={INK} strokeWidth="1.2" />
        <path className="trail-vane ev-vane" d="M229 164 q3 -7 8 -6 l1 -3 l1 4 q4 1 3 5 l-4 0 l-1 3 l-1 -3z" fill={INK} />
      </g>
      <rect x="0" y="300" width="360" height="60" fill="url(#barn-mist)" className="trail-mist" />

      {/* ---------- the apple tree ---------- */}
      <path d="M114 454 C118 420 116 384 120 348 L131 348 C130 384 134 420 138 454Z" fill="#3a2618" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M122 400 L114 392 M128 420 L136 414" stroke="#2a1a10" strokeWidth="1.5" />
      <g className="ev-branch" style={fb('0% 100%')}>
        <path d="M128 356 C142 350 156 346 176 338" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <path d="M128 356 C142 350 156 346 176 338" fill="none" stroke="#3a2618" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="178" cy="334" rx="6" ry="4" fill="#1f3d2c" stroke={INK} strokeWidth="1.5" />
      </g>
      <g className="trail-crown" style={fb('50% 100%')}>
        <g fill="#1f3d2c" stroke={INK} strokeWidth="2.5">
          <circle cx="100" cy="314" r="30" />
          <circle cx="150" cy="314" r="30" />
          <circle cx="125" cy="284" r="34" />
          <circle cx="125" cy="320" r="28" />
        </g>
        <path d="M104 300 Q112 292 122 296 M134 270 Q144 266 150 274 M140 318 Q148 312 158 316" stroke="#2c5a3e" strokeWidth="2" fill="none" strokeLinecap="round" />
        <g fill="#b8323a" stroke={INK} strokeWidth="1">
          <circle cx="96" cy="306" r="4" />
          <circle cx="150" cy="292" r="4" />
          <circle cx="120" cy="268" r="3.5" />
          <circle cx="112" cy="330" r="3.5" />
        </g>
      </g>
      <circle className="ev-apple" cx="142" cy="326" r="4" fill="#b8323a" stroke={INK} strokeWidth="1" />

      {/* ---------- chicken coop (behind the fence) ---------- */}
      <path d="M22 454 L22 414 L108 414 L108 454" fill="#6e5a3a" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M22 426 L108 426 M22 440 L108 440" stroke="#4e3e26" strokeWidth="1.5" />
      <path d="M12 418 L65 378 L118 418Z" fill="#3a2c3e" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M30 412 L65 386 M100 412 L65 386" stroke="#2a1f2e" strokeWidth="1.5" />
      <path d="M50 454 L50 432 Q62 420 74 432 L74 454Z" fill="#0c0810" stroke={INK} strokeWidth="2" />
      <g className="ev-feathers" fill="#f4efe6" stroke={INK} strokeWidth="0.8" opacity="0">
        <ellipse cx="54" cy="436" rx="4" ry="2" />
        <ellipse cx="64" cy="432" rx="4" ry="2" />
        <ellipse cx="72" cy="438" rx="4" ry="2" />
      </g>
      <g className="ev-hens" fill="#ffe9a8" style={fb('50% 50%')}>
        <circle cx="57" cy="442" r="1.5" />
        <circle cx="62" cy="442" r="1.5" />
        <circle cx="66" cy="448" r="1.3" />
        <circle cx="70" cy="448" r="1.3" />
      </g>
      <path d="M74 454 L94 474" stroke="#6e5a3a" strokeWidth="5" />
      <path d="M77 458 l3 -3 M83 464 l3 -3 M89 470 l3 -3" stroke="#4e3e26" strokeWidth="1.5" />

      {/* ---------- scarecrow and round hay bales ---------- */}
      <g className="trail-scarecrow" style={fb('50% 100%')}>
        <path d="M206 528 L206 470 M186 486 L226 486" stroke="#5a3a22" strokeWidth="4" />
        <path d="M192 484 L220 484 L216 508 L196 508Z" fill="#6a3a5a" stroke={INK} strokeWidth="2" />
        <path d="M186 486 l-4 4 M226 486 l4 4" stroke="#d9a845" strokeWidth="2" />
        <g className="ev-scarecrow-head" style={fb('50% 100%')}>
          <circle cx="206" cy="466" r="10" fill="#d9c28a" stroke={INK} strokeWidth="2" />
          <path d="M192 460 L220 460 L212 446 L200 446Z" fill="#2a1a22" stroke={INK} strokeWidth="2" />
          <path d="M201 465 l3 2 M211 465 l-3 2 M201 471 q5 3 10 0" stroke={INK} strokeWidth="1.5" fill="none" />
        </g>
      </g>
      <Bale x={120} y={512} />
      <Bale x={162} y={512} />
      <Bale x={141} y={477} />

      {/* ---------- fence and the open gate (front) ---------- */}
      <g stroke={INK} strokeWidth="2" fill="#6b5236">
        {[6, 58, 110, 162, 214, 266].map((x) => (
          <rect key={x} x={x} y="530" width="8" height="40" />
        ))}
        <rect x="0" y="538" width="276" height="6" />
        <rect x="0" y="554" width="276" height="6" />
        <rect x="272" y="524" width="9" height="48" />
        <rect x="340" y="524" width="9" height="48" />
        <rect x="349" y="538" width="11" height="6" />
        <rect x="349" y="554" width="11" height="6" />
      </g>
      {/* the gate: closed until you open it (it swings towards you on its hinge post) */}
      <g className="trail-gate ev-gate" style={{ transformBox: 'view-box', transformOrigin: '340px 548px', transform: closed0 ? 'none' : OPEN }}>
        <path d="M340 530 L281 530 L281 568 L340 568Z" fill="none" stroke="#8a6c48" strokeWidth="5" strokeLinejoin="round" />
        <path d="M340 530 L281 530 L281 568 L340 568Z" fill="none" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M281 549 L340 549 M281 568 L340 530" stroke="#8a6c48" strokeWidth="4" />
        <path d="M281 549 L340 549 M281 568 L340 530" stroke={INK} strokeWidth="0.8" opacity="0.6" />
      </g>
      <path d="M0 574 Q180 566 360 576 L360 592 L0 592Z" fill="#132219" />

        </>
      }
    />
  );
}
