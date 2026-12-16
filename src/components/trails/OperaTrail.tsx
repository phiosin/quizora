import { EASE } from '../../lib/anim';
import { sfx } from '../../lib/sound';
import type { AvatarId } from '../rigs/avatars';
import Trail, { fb, type MoveKit, type Stop } from './Trail';

/**
 * Gold: the Haunted Opera. The Maestro conducts from his organ loft high above the stage. The plan: up the aisle
 * (the curtain rises by itself), bounce off the kettle drum onto the stage, cut a sandbag and ride the fly rope up,
 * swing across onto the great chandelier, leap into the velvet opera box, and hop up the organ pipes (each one
 * plays a note) into his loft.
 */
export const OPERA_STOPS: Stop[] = [
  { x: 292, y: 540, s: 1, name: 'Front row', line: 'You slip into the empty opera house. On stage, the curtain rises by itself…', lx: 0, ly: 0 },
  { x: 120, y: 440, s: 0.9, name: 'The stage', line: 'BOOM! The kettle drum launches you onto the stage. The spotlight finds you.', lx: 0, ly: 0, path: 'M292 540 Q262 470 234 484 Q176 330 120 440' },
  { x: 58, y: 300, s: 0.82, name: 'The fly rope', line: 'Snip! A sandbag drops and the rope yanks you up into the rigging.', lx: 0, ly: 0, path: 'M120 440 L64 440 L58 300' },
  { x: 150, y: 104, s: 0.72, name: 'The chandelier', line: 'Wheee! You swing across and land on the great chandelier. It sways… the crystals tinkle.', lx: 0, ly: 0, path: 'M58 300 Q84 360 116 260 Q136 150 150 104' },
  { x: 314, y: 262, s: 0.7, name: 'The opera box', line: 'A leap into the velvet box. A cold breath… you are not alone in here.', lx: 0, ly: 0 },
  { x: 306, y: 74, s: 0.6, name: 'The organ loft', line: 'Up the organ pipes, one note at a time. The Maestro raises his baton.', lx: 0, ly: 0, path: 'M314 262 Q334 230 342 216 Q334 196 324 188 Q314 168 306 160 Q296 140 288 132 Q288 96 306 74' },
];

const INK = '#120d1f';
const GOLD = '#c9a24a';
const VELVET = '#7a0f22';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Q = (sel: string) => SVGElement | null | undefined;
const PIPES = [
  { x: 342, top: 216 },
  { x: 324, top: 188 },
  { x: 306, top: 160 },
  { x: 288, top: 132 },
];

const swayChandelier = (q: Q, amp = 6) =>
  q('.ev-chandelier')?.animate(
    [{ transform: 'rotate(0)' }, { transform: `rotate(${amp}deg)` }, { transform: `rotate(${-amp * 0.7}deg)` }, { transform: `rotate(${amp * 0.4}deg)` }, { transform: 'rotate(0)' }],
    { duration: 2200, easing: 'ease-in-out' },
  );

const OPERA_MOVES: Record<number, (k: MoveKit) => Promise<void>> = {
  // onto the kettle drum, BOOM, onto the stage
  1: async (k) => {
    k.crouch();
    await k.along('M292 540 Q262 470 234 484', 420);
    sfx.timpani();
    k.q('.ev-timpani')?.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.15,0.7)' }, { transform: 'scale(0.95,1.08)' }, { transform: 'scale(1,1)' }], { duration: 500, easing: EASE.out });
    k.q('.ev-boom')?.animate([{ opacity: 1, transform: 'scale(0.4)' }, { opacity: 0, transform: 'scale(2)' }], { duration: 600, easing: 'ease-out' });
    k.land();
    k.crouch();
    await k.along('M234 484 Q176 330 120 440', 850);
    k.land();
    sfx.step();
  },
  // walk to the rope, cut the sandbag, ride up
  2: async (k) => {
    await k.along('M120 440 L64 440', 450);
    await wait(150);
    sfx.swoosh();
    k.q('.ev-sandbag')?.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(184px)' }], { duration: 720, easing: 'cubic-bezier(0.5,0,1,1)', fill: 'forwards' });
    await k.along('M64 440 L58 300', 720);
    sfx.thud();
    k.q('.ev-dust')?.animate([{ opacity: 0.8, transform: 'scale(0.5)' }, { opacity: 0, transform: 'scale(1.8)' }], { duration: 700, easing: 'ease-out' });
    k.land();
  },
  // swing across on the rope, let go, land on the chandelier
  3: async (k) => {
    k.q('.ev-rope')?.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-28deg)', offset: 0.55 }, { transform: 'rotate(10deg)', offset: 0.8 }, { transform: 'rotate(0)' }], { duration: 1500, easing: 'ease-in-out' });
    sfx.swoosh();
    await k.along(k.route, 1100);
    k.land();
    sfx.tinkle();
    swayChandelier(k.q, 7);
  },
  // push off the chandelier into the box
  4: async (k) => {
    k.crouch();
    swayChandelier(k.q, -9);
    sfx.tinkle();
    await k.along(k.route, 900);
    k.land();
    sfx.step();
  },
  // up the organ pipes, one note each, into the loft
  5: async (k) => {
    const hops = ['M314 262 Q334 230 342 216', 'M342 216 Q334 196 324 188', 'M324 188 Q314 168 306 160', 'M306 160 Q296 140 288 132'];
    for (let i = 0; i < hops.length; i++) {
      k.crouch();
      await k.along(hops[i], 260);
      sfx.pipe(i);
      k.q(`.ev-pipe-${i}`)?.animate([{ fill: '#fff0a0' }, { fill: GOLD }], { duration: 500, easing: 'ease-out' });
      k.land();
    }
    await wait(120);
    k.crouch();
    sfx.pipe(4);
    await k.along('M288 132 Q288 96 306 74', 500);
    k.land();
  },
};

function operaEvent(i: number, q: Q) {
  if (i === 1) q('.ev-spot')?.animate([{ transform: 'rotate(8deg)' }, { transform: 'rotate(0)' }], { duration: 900, easing: EASE.out, fill: 'forwards' });
  else if (i === 4) {
    sfx.rustle();
    q('.ev-ghost-box')?.animate([{ opacity: 0, transform: 'translate(0,0)' }, { opacity: 0.55, transform: 'translate(-10px,-10px)', offset: 0.4 }, { opacity: 0, transform: 'translate(-30px,-40px)' }], { duration: 1600, easing: 'ease-out' });
  } else if (i === 5) window.setTimeout(sfx.organ, 300);
}

/** The start: you come up the aisle, and the curtain rises by itself to a ghostly organ chord. */
const OPERA_INTRO = {
  walk: 'M300 640 L296 600 L292 576',
  hop: 'M292 576 Q292 548 292 540',
  act: async (q: Q) => {
    sfx.organ();
    q('.ev-curtain')?.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0.06)' }], { duration: 1700, easing: 'cubic-bezier(0.5,0,0.3,1)', fill: 'forwards' });
    q('.ev-spot')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 900, fill: 'forwards' });
    await wait(1800);
  },
};

export default function OperaTrail({ reached, avatar, bossHere, onArrive }: { reached: number; avatar: AvatarId; bossHere?: boolean; onArrive?: (stop: number) => void }) {
  const start = reached === 0;
  return (
    <Trail
      stops={OPERA_STOPS}
      reached={reached}
      avatar={avatar}
      label="The Haunted Opera"
      onEvent={operaEvent}
      intro={OPERA_INTRO}
      moves={OPERA_MOVES}
      onArrive={onArrive}
      scene={
        <>
          <defs>
            <linearGradient id="op-wall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#14060c" />
              <stop offset="1" stopColor="#2a0a16" />
            </linearGradient>
            <linearGradient id="op-velvet" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#5a0818" />
              <stop offset="0.5" stopColor={VELVET} />
              <stop offset="1" stopColor="#5a0818" />
            </linearGradient>
            <pattern id="op-folds" width="18" height="10" patternUnits="userSpaceOnUse">
              <rect width="18" height="10" fill={VELVET} />
              <rect width="5" height="10" fill="#5a0818" />
              <rect x="12" width="3" height="10" fill="#9a1830" />
            </pattern>
            <linearGradient id="op-spot" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff3c4" stopOpacity="0.05" />
              <stop offset="1" stopColor="#fff3c4" stopOpacity="0.3" />
            </linearGradient>
            <radialGradient id="op-den" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#ff3b4e" stopOpacity="0.6" />
              <stop offset="1" stopColor="#ff3b4e" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="op-candle" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#ffcf6a" stopOpacity="0.7" />
              <stop offset="1" stopColor="#ffcf6a" stopOpacity="0" />
            </radialGradient>
            <filter id="op-glow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="1.6" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* ---------- the house: walls, painted dome, side boxes ---------- */}
          <rect width="360" height="592" fill="url(#op-wall)" />
          <g fill="none" stroke="#4a1a26" strokeWidth="1.5">
            <path d="M-20 60 Q180 -40 380 60 M-20 90 Q180 -10 380 90" />
            <path d="M60 0 L80 70 M120 0 L128 50 M240 0 L232 50 M300 0 L280 70" />
          </g>
          {[0, 1, 2].map((t) => (
            <g key={t}>
              <path d={`M0 ${150 + t * 90} L16 ${150 + t * 90} L16 ${190 + t * 90} L0 ${190 + t * 90}`} fill="#1a0610" stroke={GOLD} strokeWidth="1.5" />
              <path d={`M0 ${190 + t * 90} Q8 ${198 + t * 90} 16 ${190 + t * 90}`} fill="none" stroke={GOLD} strokeWidth="1.5" />
            </g>
          ))}
          {/* a ghost drifts past, always */}
          <g className="op-ghost" opacity="0.16" fill="#e8f0ff">
            <path d="M0 0 Q0 -20 14 -20 Q28 -20 28 0 L28 22 L23 17 L18 22 L14 17 L9 22 L5 17 L0 22Z" transform="translate(-40 236)" />
          </g>

          {/* ---------- the stage, behind the proscenium ---------- */}
          <rect x="30" y="206" width="236" height="236" fill="#0e1430" />
          <circle cx="200" cy="270" r="22" fill="#cfd6e8" opacity="0.6" />
          <path d="M30 400 Q80 360 130 392 Q190 350 266 398 L266 442 L30 442Z" fill="#141c3a" />
          <path d="M60 410 l10 -30 l10 30Z M220 404 l8 -24 l8 24Z" fill="#0a0f22" />
          {/* the spotlight (switches on when the curtain is up) */}
          <path className="ev-spot" d="M300 196 L92 442 L152 442Z" fill="url(#op-spot)" opacity={start ? 0 : 1} style={fb('100% 0%')} />
          <rect x="22" y="440" width="252" height="10" fill="#3a2418" stroke={INK} strokeWidth="2" />
          <path d="M22 450 L274 450 L270 462 L26 462Z" fill="#2a1810" stroke={INK} strokeWidth="1.5" />
          {/* the main curtain: down until you arrive */}
          <rect className="ev-curtain" x="30" y="212" width="236" height="230" fill="url(#op-folds)" stroke={INK} strokeWidth="1.5" style={{ ...fb('50% 0%'), transform: start ? 'scaleY(1)' : 'scaleY(0.06)' }} />
          {/* fly rope and sandbag (stage left) */}
          <g className="ev-rope" style={{ transformBox: 'view-box', transformOrigin: '58px 200px' }}>
            <path d="M58 200 L58 440" stroke="#d9c28a" strokeWidth="2.5" />
            <path d="M54 300 q4 4 8 0" stroke="#d9c28a" strokeWidth="2" fill="none" />
          </g>
          <path d="M72 200 L72 236" stroke="#d9c28a" strokeWidth="1.5" />
          <g className="ev-sandbag">
            <path d="M64 236 L80 236 L82 258 Q72 264 62 258Z" fill="#a8885a" stroke={INK} strokeWidth="1.5" />
            <path d="M66 236 L78 236" stroke={INK} strokeWidth="2" />
          </g>
          <ellipse className="ev-dust" cx="72" cy="440" rx="16" ry="5" fill="#d9c28a" opacity="0" style={fb('50% 50%')} />
          {/* proscenium: legs, valance, gilded arch */}
          <rect x="22" y="206" width="20" height="236" fill="url(#op-velvet)" stroke={INK} strokeWidth="1.5" />
          <rect x="254" y="206" width="20" height="236" fill="url(#op-velvet)" stroke={INK} strokeWidth="1.5" />
          <path d="M30 206 L266 206 L266 226 Q248 236 230 226 Q212 236 194 226 Q176 236 158 226 Q140 236 122 226 Q104 236 86 226 Q68 236 50 226 Q40 232 30 226Z" fill={VELVET} stroke={INK} strokeWidth="1.5" />
          <path d="M14 462 L14 210 Q148 160 282 210 L282 462" fill="none" stroke={GOLD} strokeWidth="7" />
          <path d="M14 462 L14 210 Q148 160 282 210 L282 462" fill="none" stroke={INK} strokeWidth="1.2" />
          <circle cx="148" cy="186" r="9" fill={GOLD} stroke={INK} strokeWidth="1.5" />
          <path d="M143 185 q5 -5 10 0 M144 189 q4 3 8 0" stroke={INK} strokeWidth="1.2" fill="none" />

          {/* ---------- the organ and the Maestro's loft (top right) ---------- */}
          {PIPES.map((p, i) => (
            <g key={i}>
              <rect className={`ev-pipe-${i}`} x={p.x - 8} y={p.top} width="16" height={262 - p.top} fill={GOLD} stroke={INK} strokeWidth="1.5" />
              <path d={`M${p.x - 8} ${p.top} L${p.x + 8} ${p.top}`} stroke="#fff0a0" strokeWidth="2" />
              <path d={`M${p.x - 4} ${p.top + 18} q4 -6 8 0`} fill="#1a0610" stroke={INK} strokeWidth="1" />
            </g>
          ))}
          <circle cx="310" cy="44" r="40" fill="url(#op-den)" className={bossHere ? 'trail-window hot' : 'trail-window'} />
          <path d="M272 76 L272 34 Q311 4 350 34 L350 76Z" fill="#0c0408" stroke={GOLD} strokeWidth="3" />
          <path d="M266 76 L356 76 L352 86 L270 86Z" fill={VELVET} stroke={INK} strokeWidth="1.5" />
          <g className={`trail-eyes ${bossHere ? 'hot' : ''}`} filter="url(#op-glow)">
            <path d="M298 48 Q303 43 307 49 Q302 51 298 48Z" fill="#ff3b4e" />
            <path d="M324 48 Q319 43 315 49 Q320 51 324 48Z" fill="#ff3b4e" />
          </g>

          {/* ---------- the opera box (right) ---------- */}
          <path d="M276 262 L358 262 L358 300 Q317 318 276 300Z" fill={VELVET} stroke={INK} strokeWidth="2" />
          <path d="M276 262 L358 262" stroke={GOLD} strokeWidth="4" />
          <path d="M284 276 q8 6 16 0 q8 6 16 0 q8 6 16 0 q8 6 16 0" fill="none" stroke={GOLD} strokeWidth="1.5" />
          <g className="ev-ghost-box" opacity="0" fill="#e8f0ff">
            <path d="M326 250 Q326 232 338 232 Q350 232 350 250 L350 262 L346 258 L342 262 L338 258 L334 262 L330 258 L326 262Z" />
          </g>

          {/* ---------- the great chandelier (in front, swaying) ---------- */}
          <g className="ev-chandelier" style={fb('50% 0%')}>
            <g className="op-chandelier-idle" style={fb('50% 0%')}>
              <path d="M150 0 L150 100" stroke={GOLD} strokeWidth="2" strokeDasharray="4 2" />
              <ellipse cx="150" cy="106" rx="26" ry="5" fill={GOLD} stroke={INK} strokeWidth="1.5" />
              <path d="M124 108 Q112 130 108 128 M134 110 Q126 136 128 136 M150 110 L150 140 M166 110 Q174 136 172 136 M176 108 Q188 130 192 128" stroke={GOLD} strokeWidth="2.5" fill="none" />
              <path d="M112 138 Q150 162 188 138 Q150 150 112 138Z" fill={GOLD} stroke={INK} strokeWidth="1.5" />
              {[108, 128, 150, 172, 192].map((x, i) => (
                <g key={x}>
                  <circle cx={x} cy={[128, 136, 140, 136, 128][i] - 8} r="9" fill="url(#op-candle)" className="op-flame" style={{ animationDelay: `${i * 0.3}s` }} />
                  <rect x={x - 2} y={[128, 136, 140, 136, 128][i] - 6} width="4" height="7" fill="#f4efe6" />
                  <path d={`M${x} ${[128, 136, 140, 136, 128][i] - 7} q-2 -4 0 -7 q2 3 0 7z`} fill="#ffcf6a" />
                </g>
              ))}
              {[120, 135, 150, 165, 180].map((x, i) => (
                <path key={x} d={`M${x} ${146 + (i % 2) * 4} l-2 6 l2 4 l2 -4z`} fill="#dff4ff" stroke={INK} strokeWidth="0.6" />
              ))}
            </g>
          </g>

          {/* ---------- the orchestra pit and the kettle drum ---------- */}
          <rect x="26" y="462" width="256" height="58" fill="#0c0408" />
          <g stroke="#3a2a20" strokeWidth="2">
            <path d="M70 512 L70 486 M62 486 L78 482 M120 512 L120 490 M112 490 L128 486 M170 512 L170 486 M162 486 L178 482" />
          </g>
          <g className="ev-timpani" style={fb('50% 100%')}>
            <path d="M216 486 Q218 510 234 512 Q250 510 252 486Z" fill="#b8742a" stroke={INK} strokeWidth="1.5" />
            <ellipse cx="234" cy="486" rx="18" ry="5" fill="#efe6cc" stroke={INK} strokeWidth="1.5" />
          </g>
          <circle className="ev-boom" cx="234" cy="484" r="20" fill="none" stroke="#ffcf6a" strokeWidth="2" opacity="0" style={fb('50% 50%')} />

          {/* ---------- the seats (front) ---------- */}
          {[0, 1, 2].map((r) => (
            <g key={r} fill={r % 2 ? '#5a0818' : '#6a0c1e'} stroke={INK} strokeWidth="1.5">
              {Array.from({ length: 12 }, (_, i) => i * 26 - 6 + (r % 2) * 13)
                .filter((x) => x < 270 || x > 316)
                .map((x) => (
                  <rect key={x} x={x} y={526 + r * 22} width="22" height="26" rx="7" />
                ))}
            </g>
          ))}
        </>
      }
    />
  );
}
