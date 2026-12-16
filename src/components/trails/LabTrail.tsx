import { EASE } from '../../lib/anim';
import { sfx } from '../../lib/sound';
import type { AvatarId } from '../rigs/avatars';
import Trail, { fb, type MoveKit, type Stop } from './Trail';

/**
 * Platinum: the Sunken Lab. Dr. Octavia experiments in a glass dome on the sea floor. The plan: a giant clam fires
 * you onto a coral tower, a passing sea turtle carries you to the shipwreck's mast, three jellyfish bounce you up
 * to the mouth of a glass tube, the tube sucks you through to the airlock, and the airlock flushes you up into
 * her dome.
 */
export const LAB_STOPS: Stop[] = [
  { x: 70, y: 556, s: 1, name: 'The sea floor', line: 'Down on the sea floor. Something big glows in the dark above…', lx: 0, ly: 0 },
  { x: 60, y: 420, s: 0.92, name: 'Coral tower', line: 'SNAP! The giant clam fires you up onto the coral tower in a burst of bubbles.', lx: 0, ly: 0, path: 'M70 556 Q90 520 110 540 L104 470 Q80 400 60 420' },
  { x: 236, y: 366, s: 0.84, name: 'The shipwreck', line: 'A sea turtle glides by. You hop on and ride it to the shipwreck’s mast.', lx: 0, ly: 0, path: 'M60 420 Q62 400 70 404 L210 392 Q226 344 236 366' },
  { x: 124, y: 222, s: 0.76, name: 'The glass tube', line: 'Boing, boing, boing! Three jellyfish bounce you up to the mouth of a glass tube.', lx: 0, ly: 0, path: 'M236 366 Q220 300 200 318 Q182 262 164 286 Q146 228 130 252 Q126 200 124 222' },
  { x: 300, y: 282, s: 0.7, name: 'The airlock', line: 'FWOOSH! The tube sucks you through and spits you out at the airlock. An alarm blinks.', lx: 0, ly: 0, path: 'M124 222 Q128 200 140 206 C190 176 226 290 268 262 Q290 262 300 282' },
  { x: 300, y: 152, s: 0.62, name: 'Octavia’s dome', line: 'The hatch hisses open. Water drains. Inside the dome, eight arms are waiting.', lx: 0, ly: 0, path: 'M300 282 L300 248 L300 152' },
];

const INK = '#120d1f';
const CYAN = '#3dffe0';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Q = (sel: string) => SVGElement | null | undefined;
const JELLIES = [
  { x: 200, y: 318, c: '#ff8ad8' },
  { x: 164, y: 286, c: '#b48aff' },
  { x: 130, y: 252, c: '#8ad8ff' },
];

const bubbleBurst = (q: Q, sel = '.ev-burst') =>
  q(sel)
    ?.querySelectorAll<SVGElement>('circle')
    .forEach((b, i) => b.animate([{ opacity: 0.9, transform: 'translate(0,0) scale(0.6)' }, { opacity: 0, transform: `translate(${(i - 2) * 6}px,${-60 - i * 12}px) scale(1.2)` }], { duration: 900 + i * 80, easing: 'ease-out' }));

const LAB_MOVES: Record<number, (k: MoveKit) => Promise<void>> = {
  // into the clam: it snaps shut and fires you up in a burst of bubbles
  1: async (k) => {
    k.crouch();
    await k.along('M70 556 Q90 520 110 540', 380);
    sfx.snap();
    k.q('.ev-clam-top')?.animate([{ transform: 'rotate(-38deg)' }, { transform: 'rotate(0)', offset: 0.25 }, { transform: 'rotate(0)', offset: 0.6 }, { transform: 'rotate(-38deg)' }], { duration: 1400, easing: 'ease-in-out' });
    await wait(200);
    sfx.bubbles();
    bubbleBurst(k.q);
    await k.along('M110 540 L104 470 Q80 400 60 420', 800);
    k.land();
  },
  // a sea turtle swims by; ride it to the wreck
  2: async (k) => {
    const turtle = k.q('.ev-turtle');
    const t1 = turtle?.animate([{ transform: 'translate(-140px, 0)' }, { transform: 'translate(0, 0)' }], { duration: 900, easing: EASE.out, fill: 'forwards' });
    await t1?.finished;
    k.crouch();
    await k.along('M60 420 Q62 400 70 404', 300);
    k.land();
    sfx.swoosh();
    const t2 = turtle?.animate([{ transform: 'translate(0, 0)' }, { transform: 'translate(140px, -12px)' }], { duration: 1300, easing: 'ease-in-out', fill: 'forwards' });
    await k.along('M70 404 L210 392', 1300);
    k.crouch();
    turtle?.animate([{ transform: 'translate(140px, -12px)' }, { transform: 'translate(300px, -30px)', opacity: 0 }], { duration: 1200, easing: 'ease-in', fill: 'forwards' });
    await k.along('M210 392 Q226 344 236 366', 450);
    k.land();
    sfx.step();
    window.setTimeout(() => {
      t1?.cancel();
      t2?.cancel();
      turtle?.getAnimations().forEach((a) => a.cancel());
    }, 1400);
  },
  // jellyfish trampolines
  3: async (k) => {
    const hops = ['M236 366 Q220 300 200 318', 'M200 318 Q182 262 164 286', 'M164 286 Q146 228 130 252', 'M130 252 Q126 200 124 222'];
    for (let i = 0; i < hops.length; i++) {
      k.crouch();
      await k.along(hops[i], 330);
      if (i < 3) {
        sfx.boing(i);
        k.q(`.ev-jelly-${i}`)?.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.25,0.65)' }, { transform: 'scale(0.9,1.15)' }, { transform: 'scale(1,1)' }], { duration: 450, easing: EASE.out });
      }
      k.land();
    }
    sfx.step();
  },
  // sucked through the tube
  4: async (k) => {
    sfx.hiss();
    k.q('.ev-tube')?.animate([{ opacity: 0.25 }, { opacity: 0.9 }, { opacity: 0.25 }], { duration: 1300 });
    k.crouch();
    await k.along(k.route, 1200);
    sfx.swoosh();
    k.land();
  },
  // the airlock: hatch spins open, water drains, up the shaft into the dome
  5: async (k) => {
    sfx.hiss();
    await k.q('.ev-hatch')?.animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(180deg) scale(1)', offset: 0.6 }, { transform: 'rotate(200deg) scale(0)' }], { duration: 1000, easing: 'ease-in', fill: 'forwards' }).finished;
    sfx.bubbles();
    bubbleBurst(k.q, '.ev-shaft-bubbles');
    await k.along(k.route, 1100);
    k.land();
  },
};

function labEvent(i: number, q: Q) {
  if (i === 1) {
    q('.ev-anemone')?.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0.4)' }, { transform: 'scaleY(1.1)' }, { transform: 'scaleY(1)' }], { duration: 900, easing: EASE.out });
  } else if (i === 2) {
    // a shark passes in the dark behind you
    q('.ev-shark')?.animate([{ transform: 'translate(0,0)', opacity: 0 }, { opacity: 0.5, offset: 0.2 }, { opacity: 0.5, offset: 0.8 }, { transform: 'translate(-480px,10px)', opacity: 0 }], { duration: 3800, easing: 'linear' });
  } else if (i === 3) {
    sfx.click();
    q('.ev-tube')?.animate([{ opacity: 0.25 }, { opacity: 0.8 }, { opacity: 0.3 }, { opacity: 0.7 }, { opacity: 0.25 }], { duration: 700 });
  } else if (i === 4) {
    sfx.sonar();
    q('.ev-alarm')?.animate([{ fill: '#ff3b4e' }, { fill: '#3a0a10' }], { duration: 400, iterations: 6 });
  } else if (i === 5) {
    sfx.bubbles();
  }
}

/** The start: you walk in from the bottom in a diving helmet, a sonar pings, sand puffs as you land. */
const LAB_INTRO = {
  walk: 'M40 640 L50 600 L56 586',
  hop: 'M56 586 Q62 560 70 556',
  act: async () => {
    sfx.sonar();
    await wait(600);
  },
  land: (q: Q) => {
    sfx.bubbles();
    q('.ev-sand')?.animate([{ opacity: 0.8, transform: 'scale(0.5)' }, { opacity: 0, transform: 'scale(1.8)' }], { duration: 800, easing: 'ease-out' });
    bubbleBurst(q, '.ev-land-bubbles');
  },
};

/** Small fish, a school drifting through. */
const Fish = ({ x, y, s = 1, c = '#5ad8c8' }: { x: number; y: number; s?: number; c?: string }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 0 Q6 -5 12 0 Q6 5 0 0Z M12 0 L17 -4 L17 4Z" fill={c} />
);

export default function LabTrail({ reached, avatar, bossHere, onArrive }: { reached: number; avatar: AvatarId; bossHere?: boolean; onArrive?: (stop: number) => void }) {
  return (
    <Trail
      stops={LAB_STOPS}
      reached={reached}
      avatar={avatar}
      label="The Sunken Lab"
      onEvent={labEvent}
      intro={LAB_INTRO}
      moves={LAB_MOVES}
      onArrive={onArrive}
      scene={
        <>
          <defs>
            <linearGradient id="lab-sea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0d4a5e" />
              <stop offset="0.45" stopColor="#0a2a44" />
              <stop offset="1" stopColor="#050c1e" />
            </linearGradient>
            <linearGradient id="lab-ray" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#bff6ff" stopOpacity="0.22" />
              <stop offset="1" stopColor="#bff6ff" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="lab-dome" cx="0.5" cy="0.6" r="0.6">
              <stop offset="0" stopColor={CYAN} stopOpacity="0.35" />
              <stop offset="1" stopColor={CYAN} stopOpacity="0.05" />
            </radialGradient>
            <radialGradient id="lab-glow" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor={CYAN} stopOpacity="0.5" />
              <stop offset="1" stopColor={CYAN} stopOpacity="0" />
            </radialGradient>
            <radialGradient id="lab-lure" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#fff6a0" stopOpacity="0.9" />
              <stop offset="1" stopColor="#fff6a0" stopOpacity="0" />
            </radialGradient>
            <filter id="lab-eyes" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="1.6" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* ---------- the sea: light from above, distant rocks ---------- */}
          <rect width="360" height="592" fill="url(#lab-sea)" />
          <g className="lab-rays">
            <path d="M40 0 L80 0 L10 360 L-30 360Z" fill="url(#lab-ray)" />
            <path d="M150 0 L176 0 L130 300 L100 300Z" fill="url(#lab-ray)" />
            <path d="M230 0 L270 0 L250 340 L206 340Z" fill="url(#lab-ray)" />
          </g>
          <path d="M0 470 Q40 420 80 450 Q120 400 170 440 Q220 410 260 446 Q310 404 360 430 L360 592 L0 592Z" fill="#0a1a30" />
          {/* a shark (only when you reach the wreck) */}
          <path className="ev-shark" opacity="0" d="M400 300 Q430 286 470 296 L486 284 L482 300 L486 314 L470 304 Q430 314 400 300Z M430 290 L440 274 L446 292Z" fill="#162a44" />
          {/* a school of fish, always drifting */}
          <g className="lab-school">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Fish key={i} x={20 + (i % 3) * 16} y={190 + Math.floor(i / 3) * 12 + (i % 2) * 4} s={0.8} />
            ))}
          </g>
          <g className="lab-school slow">
            {[0, 1, 2, 3].map((i) => (
              <Fish key={i} x={300 + i * 14} y={420 + (i % 2) * 8} s={0.7} c="#ffb86a" />
            ))}
          </g>

          {/* ---------- the dome on stilts (Octavia's lab) ---------- */}
          <path d="M256 172 L246 540 M344 172 L354 540 M300 282 L300 540" stroke="#2a3a50" strokeWidth="6" />
          <circle cx="300" cy="112" r="80" fill="url(#lab-glow)" className={bossHere ? 'trail-window hot' : 'trail-window'} />
          <path d="M238 160 A62 62 0 0 1 362 160Z" fill="url(#lab-dome)" stroke={CYAN} strokeWidth="2" />
          <path d="M252 140 A50 50 0 0 1 290 104" stroke="#e0fffb" strokeWidth="2" fill="none" opacity="0.5" />
          <path d="M240 128 L360 128 M262 108 L338 108" stroke={CYAN} strokeWidth="0.8" opacity="0.4" />
          {/* inside: specimen jars and the doctor's eyes */}
          <g opacity="0.85">
            <rect x="254" y="134" width="12" height="22" rx="3" fill="#1a5a4a" stroke={CYAN} strokeWidth="1" />
            <rect x="334" y="134" width="12" height="22" rx="3" fill="#4a1a5a" stroke={CYAN} strokeWidth="1" />
            <circle cx="260" cy="142" r="3" fill="#7affa0" className="lab-blink" />
            <circle cx="340" cy="144" r="3" fill="#ff8ad8" className="lab-blink" style={{ animationDelay: '0.7s' }} />
          </g>
          <g className={`trail-eyes ${bossHere ? 'hot' : ''}`} filter="url(#lab-eyes)">
            <ellipse cx="290" cy="118" rx="5" ry="6" fill={CYAN} />
            <ellipse cx="310" cy="118" rx="5" ry="6" fill={CYAN} />
            <rect x="286" y="116" width="8" height="2" fill="#000" />
            <rect x="306" y="116" width="8" height="2" fill="#000" />
          </g>
          <path d="M282 142 q-8 10 -18 8 M318 142 q8 10 18 8 M292 146 q-4 10 -12 14 M308 146 q4 10 12 14" stroke="#7a3a9a" strokeWidth="4" fill="none" strokeLinecap="round" className="lab-tentacles" />
          <rect x="232" y="158" width="136" height="14" rx="4" fill="#2a3a50" stroke={INK} strokeWidth="2" />
          {/* shaft down to the airlock */}
          <rect x="290" y="172" width="20" height="44" fill={CYAN} opacity="0.15" stroke={CYAN} strokeWidth="1.5" />
          <g className="ev-shaft-bubbles" fill="#bff6ff">
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={i} cx={296 + (i % 3) * 4} cy={214} r="2" opacity="0" />
            ))}
          </g>
          {/* the airlock */}
          <rect x="262" y="214" width="76" height="64" rx="10" fill="#34485e" stroke={INK} strokeWidth="2" />
          <circle cx="300" cy="246" r="20" fill="#0a1424" stroke="#8aa0b8" strokeWidth="3" />
          <g className="ev-hatch" style={fb('50% 50%')}>
            <circle cx="300" cy="246" r="17" fill="#5a7088" stroke={INK} strokeWidth="1.5" />
            <path d="M300 231 L300 261 M285 246 L315 246 M290 236 L310 256 M310 236 L290 256" stroke="#2a3a50" strokeWidth="2" />
            <circle cx="300" cy="246" r="4" fill="#8aa0b8" />
          </g>
          <circle className="ev-alarm" cx="326" cy="224" r="4" fill="#3a0a10" stroke={INK} strokeWidth="1" />
          <rect x="266" y="278" width="68" height="8" rx="3" fill="#2a3a50" stroke={INK} strokeWidth="1.5" />

          {/* ---------- the glass tube ---------- */}
          <path d="M124 222 Q128 200 140 206 C190 176 226 290 268 262" fill="none" stroke={CYAN} strokeWidth="16" opacity="0.15" />
          <path className="ev-tube" d="M124 222 Q128 200 140 206 C190 176 226 290 268 262" fill="none" stroke={CYAN} strokeWidth="16" opacity="0.25" />
          <path d="M124 222 Q128 200 140 206 C190 176 226 290 268 262" fill="none" stroke="#e0fffb" strokeWidth="1.5" opacity="0.6" strokeDasharray="10 6" />
          <path d="M108 226 Q124 210 140 226 L136 236 L112 236Z" fill="#34485e" stroke={INK} strokeWidth="2" />

          {/* ---------- jellyfish, bobbing ---------- */}
          {JELLIES.map((j, i) => (
            <g key={i} className="lab-jelly" style={{ animationDelay: `${i * 0.6}s` }}>
              <g className={`ev-jelly-${i}`} style={fb('50% 100%')}>
                <path d={`M${j.x - 14} ${j.y + 4} Q${j.x - 14} ${j.y - 14} ${j.x} ${j.y - 14} Q${j.x + 14} ${j.y - 14} ${j.x + 14} ${j.y + 4} Q${j.x + 7} ${j.y} ${j.x} ${j.y + 4} Q${j.x - 7} ${j.y} ${j.x - 14} ${j.y + 4}Z`} fill={j.c} opacity="0.8" stroke={INK} strokeWidth="1.2" />
                <path d={`M${j.x - 8} ${j.y - 6} q4 -5 8 -4`} stroke="#fff" strokeWidth="1.5" fill="none" opacity="0.7" />
              </g>
              <path d={`M${j.x - 8} ${j.y + 4} q-3 10 2 20 M${j.x} ${j.y + 4} q3 12 -2 24 M${j.x + 8} ${j.y + 4} q3 10 -2 18`} stroke={j.c} strokeWidth="1.5" fill="none" opacity="0.7" className="lab-tendrils" />
            </g>
          ))}

          {/* ---------- the shipwreck ---------- */}
          <path d="M160 540 L174 486 L318 470 L330 528Z" fill="#3a2a22" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M176 500 L320 486 M178 514 L324 502" stroke="#2a1c16" strokeWidth="2" />
          <circle cx="210" cy="508" r="5" fill="#0a1424" stroke={INK} strokeWidth="1.5" />
          <circle cx="250" cy="504" r="5" fill="#0a1424" stroke={INK} strokeWidth="1.5" />
          <circle cx="290" cy="500" r="5" fill="#0a1424" stroke={INK} strokeWidth="1.5" />
          <path d="M232 478 L238 370" stroke="#4a3a2a" strokeWidth="6" />
          <path d="M224 372 L250 368 L248 380 L226 382Z" fill="#4a3a2a" stroke={INK} strokeWidth="1.5" />
          <path d="M236 404 L262 420 L236 436" fill="#5a6a5a" opacity="0.6" stroke={INK} strokeWidth="1" />

          {/* ---------- the turtle (swims in when you need it) ---------- */}
          <g className="ev-turtle" style={{ transform: 'translate(-140px, 0)' }}>
            <g transform="translate(70 408)">
              <ellipse rx="26" ry="10" fill="#4a7a4a" stroke={INK} strokeWidth="2" />
              <path d="M-16 -4 Q0 -14 16 -4" stroke="#2a5a2a" strokeWidth="2" fill="none" />
              <circle cx="30" cy="-2" r="7" fill="#7aaa6a" stroke={INK} strokeWidth="1.5" />
              <circle cx="32" cy="-4" r="1.5" fill={INK} />
              <path d="M10 8 L22 18 M-14 8 L-24 16 M14 -8 L24 -18" stroke="#7aaa6a" strokeWidth="5" strokeLinecap="round" />
            </g>
          </g>

          {/* ---------- coral tower, kelp, the giant clam, the sea floor ---------- */}
          <path d="M40 560 L44 500 Q36 470 48 450 Q42 432 58 424 Q76 428 72 450 Q84 470 76 500 L80 560Z" fill="#c84a6a" stroke={INK} strokeWidth="2" />
          <g className="ev-anemone" style={fb('50% 100%')}>
            <path d="M48 426 q-4 -10 2 -14 M56 424 q0 -12 6 -14 M64 425 q4 -10 10 -10" stroke="#ff9ac0" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
          <circle cx="56" cy="470" r="3" fill="#ff9ac0" />
          <circle cx="66" cy="492" r="2.5" fill="#ff9ac0" />
          {[[12, 560, 90], [150, 562, 70], [330, 560, 110], [346, 562, 70]].map(([x, y, h], i) => (
            <path key={i} className="lab-kelp" style={{ ...fb('50% 100%'), animationDelay: `${i * 0.8}s` }} d={`M${x} ${y} Q${x - 10} ${y - h / 3} ${x} ${y - (2 * h) / 3} Q${x + 10} ${y - h * 0.85} ${x} ${y - h}`} stroke="#2a7a5a" strokeWidth="5" fill="none" strokeLinecap="round" />
          ))}
          <path d="M0 548 Q90 536 180 548 Q270 558 360 544 L360 592 L0 592Z" fill="#3a3a4a" />
          <path d="M0 560 Q90 552 180 562 Q270 570 360 558" stroke="#4a4a5c" strokeWidth="2" fill="none" />
          {/* the anglerfish in the dark corner */}
          <g className="lab-angler">
            <path d="M318 572 Q300 560 308 548" stroke="#3a3a4a" strokeWidth="1.5" fill="none" />
            <circle cx="308" cy="546" r="7" fill="url(#lab-lure)" />
            <circle cx="308" cy="546" r="2" fill="#fff6a0" />
          </g>
          {/* the giant clam */}
          <g>
            <path d="M88 548 Q110 562 132 548 Q110 540 88 548Z" fill="#8a7aa8" stroke={INK} strokeWidth="2" />
            <g className="ev-clam-top" style={{ ...fb('0% 100%'), transform: 'rotate(-38deg)' }}>
              <path d="M88 548 Q110 524 132 548 Q110 540 88 548Z" fill="#a896c8" stroke={INK} strokeWidth="2" />
              <path d="M96 544 L100 534 M110 542 L110 530 M124 544 L120 534" stroke="#7a6a98" strokeWidth="1.2" />
            </g>
            <circle cx="110" cy="545" r="4" fill="#f4efe6" stroke={INK} strokeWidth="1" />
          </g>
          <g className="ev-burst" fill="#bff6ff">
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={i} cx={106 + i * 2} cy={536} r={2 + (i % 2)} opacity="0" />
            ))}
          </g>
          <ellipse className="ev-sand" cx="70" cy="558" rx="16" ry="4" fill="#8a8aa0" opacity="0" style={fb('50% 50%')} />
          <g className="ev-land-bubbles" fill="#bff6ff">
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={i} cx={64 + i * 3} cy={540} r="1.8" opacity="0" />
            ))}
          </g>
          {/* bubbles rising, always */}
          <g fill="none" stroke="#bff6ff" strokeWidth="1" opacity="0.5">
            {[[30, 0], [96, 2.5], [180, 1.2], [272, 3.4], [340, 0.6], [150, 4.2]].map(([x, d], i) => (
              <circle key={i} cx={x} cy="580" r={2 + (i % 3)} className="lab-bubble" style={{ animationDelay: `${d}s`, animationDuration: `${6 + (i % 3) * 2}s` }} />
            ))}
          </g>
        </>
      }
    />
  );
}
