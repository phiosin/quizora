import { EASE } from '../../lib/anim';
import { sfx } from '../../lib/sound';
import type { AvatarId } from '../rigs/avatars';
import Trail, { Cloud, fb, Stars, type MoveKit, type Stop } from './Trail';

/**
 * Silver: the Clocktower. Madame Renard hides every stolen date at the top of the old town's clocktower.
 * The plan: from the fountain in the square, bounce off the market stall's awning, climb onto the bakery roof,
 * leap onto the clock's minute hand, up onto the great bell, and in through the round window under the spire.
 */
export const CLOCK_STOPS: Stop[] = [
  { x: 70, y: 554, s: 1, name: 'The fountain', line: 'Splash! Into the old fountain. High above, the clock ticks towards midnight.', lx: 0, ly: 0 },
  { x: 84, y: 450, s: 0.92, name: 'Market stall', line: 'Whoosh! The fountain shoots you up onto the market stall.', lx: 0, ly: 0, path: 'M70 554 L70 392 Q80 380 84 450' },
  { x: 160, y: 310, s: 0.84, name: 'Bakery roof', line: 'Boing, boing, BOING! Off the awning and onto the bakery roof. It smells of warm bread.', lx: 0, ly: 0 },
  { x: 210, y: 262, s: 0.8, name: 'The chimney', line: 'Up onto the chimney. It rumbles and grumbles under your feet…', lx: 0, ly: 0 },
  { x: 266, y: 210, s: 0.74, name: 'Minute hand', line: 'WHOOMPH! A puff of hot smoke blows you up onto the clock’s minute hand.', lx: 0, ly: 0, path: 'M210 262 Q206 160 266 210' },
  { x: 288, y: 104, s: 0.62, name: 'Renard’s den', line: 'Tick… tock… midnight! The hand lifts you to a round window. Green eyes, and a thousand stolen clocks.', lx: 0, ly: 0, path: 'M266 210 A22 22 0 0 1 288 188 Q292 136 288 104' },
];

const INK = '#120d1f';
const STONE = '#3e3a56';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Q = (sel: string) => SVGElement | null | undefined;

/** Water drops flying out of the fountain. */
function splash(q: Q, big = false) {
  sfx.splash();
  q('.ev-splash')
    ?.querySelectorAll<SVGElement>('circle')
    .forEach((d, i) => {
      const dx = (i - 2.5) * (big ? 14 : 9);
      d.animate([{ opacity: 1, transform: 'translate(0,0)' }, { opacity: 1, transform: `translate(${dx * 0.6}px,${big ? -36 : -22}px)`, offset: 0.4 }, { opacity: 0, transform: `translate(${dx}px,6px)` }], { duration: 700, easing: 'ease-out' });
    });
}

/** The special moves: the geyser, the trampoline awning, the ride on the minute hand. */
const CLOCK_MOVES: Record<number, (k: MoveKit) => Promise<void>> = {
  // the fountain shoots you up
  1: async (k) => {
    sfx.geyser();
    k.q('.ev-geyser')?.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)', offset: 0.3 }, { transform: 'scaleY(1.05)', offset: 0.7 }, { transform: 'scaleY(0)' }], { duration: 1500, easing: 'ease-in-out' });
    k.crouch();
    await wait(250);
    splash(k.q, true);
    await k.along(k.route, 950);
    k.land();
    sfx.step();
  },
  // trampoline: a third of the way up, two thirds, then the whole jump onto the bakery roof
  2: async (k) => {
    const aw = k.q('.ev-awning');
    for (let i = 0; i < 2; i++) {
      k.crouch();
      await k.along(['M84 450 Q84 344 84 450', 'M84 450 Q84 236 84 450'][i], [420, 560][i], 0, 1);
      sfx.boing(i);
      aw?.animate([{ transform: 'scaleY(1)' }, { transform: `scaleY(${0.7 - i * 0.12})` }, { transform: 'scaleY(1.1)' }, { transform: 'scaleY(1)' }], { duration: 420, easing: EASE.out });
      k.land();
    }
    sfx.boing(3);
    k.crouch();
    await k.along(k.route, 800);
    k.land();
    sfx.step();
  },
  // the chimney blows you up onto the minute hand
  4: async (k) => {
    sfx.puff();
    k.q('.ev-rumble')?.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-1.5px)' }, { transform: 'translateX(1.5px)' }, { transform: 'translateX(0)' }], { duration: 120, iterations: 4 });
    k.crouch();
    await wait(450);
    sfx.geyser();
    k.q('.ev-smoke')?.animate([{ opacity: 1, transform: 'translate(0,0) scale(0.8)' }, { opacity: 0.9, transform: 'translate(10px,-40px) scale(2.6)', offset: 0.5 }, { opacity: 0, transform: 'translate(30px,-80px) scale(3.4)' }], { duration: 1400, easing: EASE.out });
    await k.along(k.route, 900);
    k.land();
    sfx.tick();
  },
  // the hand sweeps up to midnight, the bell strikes, you jump into the window
  5: async (k) => {
    k.q('.ev-minute')?.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(90deg)' }], { duration: 1500, easing: 'steps(15, end)', fill: 'forwards' });
    k.q('.ev-hour')?.animate([{ transform: 'rotate(-30deg)' }, { transform: 'rotate(0)' }], { duration: 1500, easing: 'steps(15, end)', fill: 'forwards' });
    const t = window.setInterval(sfx.tick, 100);
    window.setTimeout(() => window.clearInterval(t), 1600);
    await k.along('M266 210 A22 22 0 0 1 288 188', 1500);
    window.clearInterval(t);
    sfx.bell();
    k.q('.ev-bell')?.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(14deg)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(0)' }], { duration: 800, easing: EASE.out });
    k.q('.ev-rings')?.animate([{ opacity: 0.9, transform: 'scale(0.6)' }, { opacity: 0, transform: 'scale(1.8)' }], { duration: 900, easing: 'ease-out' });
    k.crouch();
    await wait(350);
    await k.along('M288 188 Q292 136 288 104', 600);
    k.land();
  },
};

/** Something happens at every stop. */
function clockEvent(i: number, q: Q) {
  if (i === 2) {
    sfx.puff();
    q('.ev-smoke')?.animate([{ opacity: 0.8, transform: 'translate(0,0) scale(0.6)' }, { opacity: 0, transform: 'translate(8px,-40px) scale(1.6)' }], { duration: 1500, easing: EASE.out });
  } else if (i === 5) {
    window.setTimeout(sfx.bell, 300);
  }
}

/** A row of old-town houses, deterministic. */
const HOUSES = [
  { x: 0, w: 34, h: 62, roof: 'peak' },
  { x: 34, w: 28, h: 80, roof: 'flat' },
  { x: 62, w: 40, h: 56, roof: 'peak' },
  { x: 274, w: 30, h: 74, roof: 'peak' },
  { x: 304, w: 26, h: 52, roof: 'flat' },
  { x: 330, w: 34, h: 86, roof: 'peak' },
];

/** The start: you come up from the bottom of the square and jump into the fountain. Splash. */
const CLOCK_INTRO = {
  walk: 'M130 640 L118 600 L108 590',
  hop: 'M108 590 Q92 536 70 554',
  land: (q: Q) => splash(q),
};

export default function ClockTrail({ reached, avatar, bossHere, onArrive }: { reached: number; avatar: AvatarId; bossHere?: boolean; onArrive?: (stop: number) => void }) {
  return (
    <Trail
      stops={CLOCK_STOPS}
      reached={reached}
      avatar={avatar}
      label="The Clocktower"
      onEvent={clockEvent}
      intro={CLOCK_INTRO}
      moves={CLOCK_MOVES}
      onArrive={onArrive}
      scene={
        <>
          <defs>
            <radialGradient id="ct-moon" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#e9f5d0" stopOpacity="0.45" />
              <stop offset="1" stopColor="#e9f5d0" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="ct-den" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#8dff5a" stopOpacity="0.6" />
              <stop offset="1" stopColor="#8dff5a" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ct-tower" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#4a4666" />
              <stop offset="0.6" stopColor={STONE} />
              <stop offset="1" stopColor="#2c2942" />
            </linearGradient>
            <linearGradient id="ct-mist" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2a2a4a" stopOpacity="0" />
              <stop offset="0.6" stopColor="#2a2a4a" stopOpacity="0.5" />
              <stop offset="1" stopColor="#2a2a4a" stopOpacity="0" />
            </linearGradient>
            <filter id="ct-glow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="1.6" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* ---------- sky: a huge moon behind the tower ---------- */}
          <Stars pts={[[30, 40], [90, 24], [140, 70], [320, 30], [340, 140], [20, 160], [110, 130], [300, 190], [60, 220], [330, 250]]} />
          <circle cx="280" cy="150" r="100" fill="url(#ct-moon)" />
          <circle cx="280" cy="150" r="58" fill="#e6efcf" />
          <circle cx="252" cy="128" r="8" fill="#cfdab4" />
          <circle cx="314" cy="178" r="6" fill="#cfdab4" />
          <circle cx="318" cy="118" r="4" fill="#cfdab4" />
          <Cloud x={50} y={110} s={1.2} cls="trail-cloud c1" />
          <Cloud x={300} y={210} s={1} o={0.8} cls="trail-cloud c2" />
          <Cloud x={150} y={190} s={0.8} o={0.6} cls="trail-cloud c3" />
          <g className="trail-bats" fill={INK}>
            <path d="M120 84 q5 -5 8 0 q3 -5 8 0 q-5 -2 -8 3 q-3 -5 -8 -3z" />
            <path d="M318 80 q4 -4 7 0 q3 -4 7 0 q-4 -2 -7 3 q-3 -5 -7 -3z" />
          </g>

          {/* ---------- far back: the old town's rooftops ---------- */}
          <path d="M0 330 L0 300 L20 300 L20 286 L36 270 L52 286 L52 300 L84 300 L84 280 L100 280 L100 300 L130 300 L144 284 L158 300 L176 300 L176 330Z M280 330 L280 296 L296 280 L312 296 L322 296 L322 270 L332 262 L342 270 L342 296 L360 296 L360 330Z" fill="#221e3e" />
          <g fill="#ffcf6a" opacity="0.7">
            <rect x="26" y="306" width="4" height="5" />
            <rect x="90" y="288" width="4" height="5" />
            <rect x="300" y="304" width="4" height="5" />
            <rect x="330" y="278" width="4" height="5" />
          </g>

          {/* ---------- the clocktower ---------- */}
          <g transform="translate(56 0)">
          {/* spire */}
          <path d="M210 120 L232 36 L254 120Z" fill="#2a2440" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M232 36 L232 120" stroke="#3a3356" strokeWidth="1.5" />
          <path d="M232 36 L232 22 M226 28 L238 28" stroke={INK} strokeWidth="2" />
          <circle cx="232" cy="92" r="30" fill="url(#ct-den)" className={bossHere ? 'trail-window hot' : 'trail-window'} />
          <circle cx="232" cy="92" r="11" fill="#0c0810" stroke="#c9a24a" strokeWidth="2.5" />
          <g className={`trail-eyes ${bossHere ? 'hot' : ''}`} filter="url(#ct-glow)">
            <path d="M224 91 Q228 87 231 92 Q227 94 224 91Z" fill="#8dff5a" />
            <path d="M240 91 Q236 87 233 92 Q237 94 240 91Z" fill="#8dff5a" />
          </g>
          {/* belfry */}
          <path d="M204 162 L204 120 L260 120 L260 162Z" fill="url(#ct-tower)" stroke={INK} strokeWidth="2.5" />
          <path d="M210 160 L210 134 Q218 124 226 134 L226 160Z M238 160 L238 134 Q246 124 254 134 L254 160Z" fill="#0c0810" />
          <path d="M200 120 L264 120" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <g className="ev-rings" opacity="0" style={fb('50% 50%')} fill="none" stroke="#f2d27a" strokeWidth="1.5">
            <circle cx="232" cy="146" r="24" />
            <circle cx="232" cy="146" r="34" opacity="0.6" />
          </g>
          <g className="ev-bell" style={fb('50% 0%')}>
            <path d="M232 126 L232 132" stroke={INK} strokeWidth="2" />
            <path d="M222 156 Q222 134 232 132 Q242 134 242 156 L245 159 L219 159Z" fill="#c9a24a" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <path d="M226 150 Q226 140 230 137" stroke="#f2d27a" strokeWidth="1.5" fill="none" />
            <circle cx="232" cy="160" r="2.5" fill="#8a6a2a" stroke={INK} strokeWidth="1" />
          </g>
          {/* body */}
          <path d="M198 470 L202 162 L262 162 L266 470Z" fill="url(#ct-tower)" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <g stroke="#2c2942" strokeWidth="1.2">
            {Array.from({ length: 13 }, (_, i) => 270 + i * 16).map((y, i) => (
              <path key={y} d={`M${i % 2 ? 206 : 214} ${y} l14 0 M${i % 2 ? 238 : 246} ${y} l14 0`} />
            ))}
          </g>
          <path d="M196 162 L268 162 M196 250 L268 250" stroke={INK} strokeWidth="3" />
          {/* the clock */}
          <circle cx="232" cy="212" r="32" fill="#2a2440" stroke={INK} strokeWidth="2.5" />
          <circle cx="232" cy="212" r="27" fill="#efe6cc" stroke="#c9a24a" strokeWidth="2.5" />
          <g stroke={INK} strokeWidth="2" strokeLinecap="round">
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i * Math.PI) / 6;
              return <path key={i} d={`M${232 + Math.sin(a) * 21} ${212 - Math.cos(a) * 21} L${232 + Math.sin(a) * 24} ${212 - Math.cos(a) * 24}`} />;
            })}
          </g>
          <g className="ev-hour" style={{ ...fb('50% 100%'), transform: 'rotate(-30deg)' }}>
            <path d="M232 212 L232 196" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          </g>
          <g className="ev-minute" style={fb('100% 50%')}>
            <path d="M232 212 L206 212" stroke={INK} strokeWidth="4" strokeLinecap="round" />
            <path d="M210 209 L204 212 L210 215Z" fill={INK} />
          </g>
          <g className="ct-second" style={fb('50% 84.6%')}>
            <path d="M232 216 L232 190" stroke="#b0123c" strokeWidth="1.2" />
          </g>
          <circle cx="232" cy="212" r="3" fill="#c9a24a" stroke={INK} strokeWidth="1" />
          {/* door + lit windows */}
          <path d="M220 470 L220 438 Q232 424 244 438 L244 470Z" fill="#1a1428" stroke={INK} strokeWidth="2" />
          <path d="M226 300 L226 284 Q232 276 238 284 L238 300Z M226 370 L226 354 Q232 346 238 354 L238 370Z" fill="#ffcf6a" stroke={INK} strokeWidth="1.5" className="ct-window" />
          </g>
          <rect x="0" y="320" width="360" height="60" fill="url(#ct-mist)" className="trail-mist" />

          {/* ---------- the bakery ---------- */}
          <g transform="translate(28 0)">
          <path d="M112 470 L112 330 L192 330 L192 470Z" fill="#6a4a3a" stroke={INK} strokeWidth="2.5" />
          <path d="M104 334 L152 290 L200 334Z" fill="#4a2a3a" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M118 328 L152 298 M186 328 L152 298" stroke="#36202c" strokeWidth="1.5" />
          <g className="ev-rumble">
            <path d="M176 314 L176 268 L188 268 L188 324Z" fill="#5a3a30" stroke={INK} strokeWidth="2" />
            <path d="M173 268 L191 268 L191 274 L173 274Z" fill="#4a2a24" stroke={INK} strokeWidth="1.5" />
          </g>
          <g className="ev-smoke" fill="#8a86a0" opacity="0" style={fb('50% 100%')}>
            <circle cx="182" cy="262" r="6" />
            <circle cx="188" cy="252" r="5" />
            <circle cx="184" cy="242" r="4" />
          </g>
          <g className="ct-smoke" fill="#6a6680" opacity="0.5">
            <circle cx="182" cy="262" r="4" />
          </g>
          <rect x="124" y="352" width="22" height="22" fill="#ffcf6a" stroke={INK} strokeWidth="2" className="ct-window" />
          <rect x="158" y="352" width="22" height="22" fill="#ffcf6a" stroke={INK} strokeWidth="2" />
          <path d="M135 352 L135 374 M124 363 L146 363 M169 352 L169 374 M158 363 L180 363" stroke={INK} strokeWidth="1.5" />
          <path d="M126 420 L126 470 L150 470 L150 420Z" fill="#2a1a22" stroke={INK} strokeWidth="2" />
          <path d="M118 400 L186 400 L180 412 L124 412Z" fill="#8a2a3a" stroke={INK} strokeWidth="1.5" />
          <text x="152" y="409" textAnchor="middle" fontSize="7" fontWeight="900" fill="#f2e6cc">BAKERY</text>

          </g>

          {/* ---------- the market stall ---------- */}
          <path d="M40 500 L40 452 M128 500 L128 452" stroke="#5a3a22" strokeWidth="4" />
          <g className="ev-awning" style={fb('50% 0%')}>
            <path d="M32 452 L136 452 L128 470 L40 470Z" fill="#e9dcc4" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <path d="M48 452 L50 470 M64 452 L62 470 M80 452 L78 470 M96 452 L94 470 M112 452 L108 470" stroke="#b0123c" strokeWidth="8" />
            <path d="M40 470 q6 6 12 0 q6 6 12 0 q6 6 12 0 q6 6 12 0 q6 6 12 0 q6 6 12 0 q6 6 12 0" fill="#e9dcc4" stroke={INK} strokeWidth="1.5" />
          </g>
          <path d="M36 500 L132 500 L132 518 L36 518Z" fill="#6b5236" stroke={INK} strokeWidth="2" />
          <g stroke={INK} strokeWidth="1.2">
            <circle cx="56" cy="496" r="6" fill="#e05a3a" />
            <circle cx="68" cy="497" r="5" fill="#f2a03a" />
            <circle cx="96" cy="496" r="6" fill="#7ab648" />
            <circle cx="110" cy="497" r="5" fill="#e05a3a" />
          </g>

          {/* ---------- the square: cobbles, lamp, fountain ---------- */}
          <path d="M0 520 Q180 506 360 522 L360 592 L0 592Z" fill="#26223a" />
          <g stroke="#1a1730" strokeWidth="1.2" fill="none">
            <path d="M0 540 Q180 528 360 542 M0 560 Q180 550 360 562 M0 580 Q180 572 360 582" />
            {Array.from({ length: 16 }, (_, i) => i * 24).map((x, i) => (
              <path key={x} d={`M${x + (i % 2) * 12} 532 l-2 10 M${x + 6} 552 l-2 10 M${x + (i % 2) * 10} 571 l-2 10`} />
            ))}
          </g>
          <path d="M340 560 L340 470" stroke={INK} strokeWidth="4" />
          <path d="M332 470 L348 470 L344 456 L336 456Z" fill="#ffcf6a" stroke={INK} strokeWidth="2" className="ct-window" />
          <circle cx="340" cy="464" r="18" fill="#ffcf6a" opacity="0.12" />
          <path d="M34 556 Q34 576 70 576 Q106 576 106 556Z" fill="#4a4666" stroke={INK} strokeWidth="2" />
          <ellipse cx="70" cy="556" rx="36" ry="8" fill="#3a6a8a" stroke={INK} strokeWidth="2" />
          <path d="M70 552 L70 532" stroke="#4a4666" strokeWidth="5" />
          <path d="M70 532 Q60 526 58 540 M70 532 Q80 526 82 540" stroke="#8fd3ff" strokeWidth="1.5" fill="none" className="ct-water" />
          <path className="ev-geyser" d="M60 552 Q66 470 62 388 Q70 376 78 388 Q74 470 80 552Z" fill="#8fd3ff" opacity="0.85" stroke="#d8f2ff" strokeWidth="1.5" style={{ ...fb('50% 100%'), transform: 'scaleY(0)' }} />
          <g className="ev-splash" fill="#bfe8ff">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <circle key={i} cx={70} cy={550} r={2.2} opacity="0" />
            ))}
          </g>
        </>
      }
    />
  );
}
