import { useEffect, useId, useRef } from 'react';
import { EASE, Player, type Rig } from '../../lib/anim';
import type { Voice } from '../../lib/sound';

/**
 * The six bosses. All are drawn on the same skeleton of named parts, so one set of clips moves them all:
 *   aura · body · head · eyes · pupils · lids · brows · jaw · armL · armR · tail · extra
 * Rules for drawing a boss (see docs/concept.md):
 * - A villain, not a mascot: narrowed, glowing eyes; brows that point down to the nose; a mouth that can sneer.
 * - Dark, rich body colours; one glow colour per boss (eyes and aura).
 * - 3 px ink outline, flat fills, a few hand-drawn details. viewBox 240 × 260, feet at y ≈ 246.
 */

export type BossId = 'owl' | 'fox' | 'maestro' | 'octopus' | 'bear' | 'dragon';
export type BossMood = 'appear' | 'idle' | 'talk' | 'taunt' | 'hit' | 'gloat' | 'defeated';

const INK = '#120d1f';
const L = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const pv = (origin: string): React.CSSProperties => ({ transformBox: 'fill-box', transformOrigin: origin });
const shut: React.CSSProperties = { ...pv('50% 0%'), transform: 'scaleY(0)' };

// ---------------------------------------------------------------- clips (shared by every boss)
const T = (x = 0, y = 0, r = 0, sx = 1, sy = sx) => ({ transform: `translate(${x}px, ${y}px) rotate(${r}deg) scale(${sx}, ${sy})` });

export const BOSS_RIG: Rig = {
  idle: {
    duration: 3600,
    loop: true,
    tracks: [
      { part: 'body', frames: [T(), T(0, -3, 0, 1.012, 1.03), T()] },
      { part: 'head', duration: 6200, frames: [T(-1, 0, -2.5), T(2, 1, 3), T(-1, 0, -2.5)] },
      { part: 'armL', frames: [T(), T(0, 0, 4), T()] },
      { part: 'armR', frames: [T(), T(0, 0, -4), T()] },
      { part: 'tail', duration: 2800, frames: [T(0, 0, -5), T(0, 0, 6), T(0, 0, -5)] },
      { part: 'aura', duration: 4200, frames: [{ opacity: 0.55, ...T(0, 0, 0, 0.96) }, { opacity: 0.95, ...T(0, 0, 0, 1.04) }, { opacity: 0.55, ...T(0, 0, 0, 0.96) }] },
      { part: 'eyes', duration: 2300, frames: [{ opacity: 1 }, { opacity: 0.78 }, { opacity: 1 }] },
    ],
  },
  talk: {
    duration: 1100,
    loop: true,
    tracks: [
      { part: 'jaw', frames: [T(), T(0, 0, 0, 1, 1.8), T(0, 0, 0, 1, 1.15), T(0, 0, 0, 1, 2), T(0, 0, 0, 1, 1.3), T(0, 0, 0, 1, 1.7), T()] },
      { part: 'head', frames: [T(0, 0, -2), T(0, 2, 2), T(0, 0, -1), T(0, 2, 3), T(0, 0, -2)] },
      { part: 'brows', frames: [T(), T(0, 3), T(), T(0, 2), T()] },
      { part: 'body', frames: [T(), T(0, -2, 0, 1.01, 1.02), T()] },
      { part: 'aura', frames: [{ opacity: 0.8 }, { opacity: 1 }, { opacity: 0.8 }] },
    ],
  },
  appear: {
    duration: 1700,
    then: 'idle',
    easing: EASE.out,
    tracks: [
      { part: 'aura', frames: [{ opacity: 0, ...T(0, 0, 0, 0.3) }, { opacity: 1, ...T(0, 0, 0, 1.15), offset: 0.35 }, { opacity: 0.8, ...T() }] },
      {
        part: 'body',
        frames: [
          { opacity: 0, ...T(0, 70, 0, 0.55, 0.7) },
          { opacity: 0, ...T(0, 70, 0, 0.55, 0.7), offset: 0.2 },
          { opacity: 1, ...T(0, -12, 0, 1.06, 1.1), offset: 0.55 },
          { opacity: 1, ...T(0, 3, 0, 1.03, 0.96), offset: 0.72 },
          { opacity: 1, ...T() },
        ],
      },
      { part: 'brows', frames: [T(0, -8), T(0, -8, 0), { ...T(0, 5), offset: 0.7 }, T()] },
      { part: 'jaw', frames: [T(), { ...T(0, 0, 0, 1, 1), offset: 0.55 }, { ...T(0, 0, 0, 1, 2.1), offset: 0.7 }, T()] },
    ],
  },
  taunt: {
    duration: 1700,
    then: 'idle',
    tracks: [
      {
        part: 'body',
        frames: [T(), { ...T(0, 5, 0, 1.04, 0.95), offset: 0.15 }, { ...T(0, -8, 0, 1.08, 1.08), offset: 0.35, easing: EASE.back }, { ...T(0, -8, 0, 1.08, 1.08), offset: 0.8 }, T()],
      },
      { part: 'head', frames: [T(), { ...T(0, 0, -6), offset: 0.15 }, { ...T(0, 4, 7), offset: 0.35 }, { ...T(0, 4, 4), offset: 0.8 }, T()] },
      { part: 'brows', frames: [T(), { ...T(0, 5), offset: 0.3 }, { ...T(0, 5), offset: 0.85 }, T()] },
      { part: 'jaw', frames: [T(), { ...T(0, 0, 0, 1, 1.9), offset: 0.35 }, { ...T(0, 0, 0, 1, 1.5), offset: 0.6 }, { ...T(0, 0, 0, 1, 1.9), offset: 0.8 }, T()] },
      { part: 'armR', frames: [T(), { ...T(0, 0, 10), offset: 0.15 }, { ...T(0, 0, -38), offset: 0.35, easing: EASE.back }, { ...T(0, 0, -30), offset: 0.55 }, { ...T(0, 0, -38), offset: 0.8 }, T()] },
      { part: 'eyes', frames: [{ opacity: 1 }, { opacity: 0.6, offset: 0.15 }, { opacity: 1, offset: 0.35 }, { opacity: 1 }] },
    ],
  },
  hit: {
    duration: 900,
    then: 'idle',
    easing: EASE.out,
    tracks: [
      { part: 'body', frames: [T(), { ...T(-16, 0, -5, 1.07, 0.92), offset: 0.12 }, { ...T(10, 0, 3, 0.97, 1.03), offset: 0.38 }, { ...T(-4, 0, -1), offset: 0.62 }, T()] },
      { part: 'head', frames: [T(), { ...T(0, 0, 14), offset: 0.12 }, { ...T(0, 0, -8), offset: 0.42 }, T()] },
      { part: 'pupils', frames: [T(), { ...T(0, 0, 0, 0.4), offset: 0.12 }, { ...T(0, 0, 0, 0.4), offset: 0.6 }, T()] },
      { part: 'brows', frames: [T(), { ...T(0, -7), offset: 0.12 }, { ...T(0, 6), offset: 0.5 }, T()] },
      { part: 'jaw', frames: [T(), { ...T(0, 0, 0, 1, 1.7), offset: 0.12 }, T()] },
      { part: 'eyes', frames: [{ opacity: 1 }, { opacity: 0.2, offset: 0.12 }, { opacity: 1, offset: 0.4 }, { opacity: 1 }] },
    ],
  },
  gloat: {
    duration: 1800,
    then: 'idle',
    tracks: [
      {
        part: 'body',
        frames: [T(), ...[0.12, 0.24, 0.36, 0.48, 0.6, 0.72].map((o, i) => ({ ...T(0, i % 2 ? 0 : -7 + i, 0, 1, i % 2 ? 0.97 : 1.02), offset: o })), T()],
      },
      { part: 'head', frames: [T(), { ...T(0, -2, -12), offset: 0.15 }, { ...T(0, -2, -10), offset: 0.8 }, T()] },
      { part: 'jaw', frames: [T(), ...[0.15, 0.27, 0.39, 0.51, 0.63, 0.75].map((o, i) => ({ ...T(0, 0, 0, 1, i % 2 ? 1.4 : 2.2), offset: o })), T()] },
      { part: 'lids', frames: [{ transform: 'scaleY(0)' }, { transform: 'scaleY(0.5)', offset: 0.15 }, { transform: 'scaleY(0.5)', offset: 0.85 }, { transform: 'scaleY(0)' }] },
      { part: 'armL', frames: [T(), { ...T(0, 0, 22), offset: 0.2 }, { ...T(0, 0, 14), offset: 0.5 }, { ...T(0, 0, 22), offset: 0.8 }, T()] },
      { part: 'armR', frames: [T(), { ...T(0, 0, -22), offset: 0.2 }, { ...T(0, 0, -14), offset: 0.5 }, { ...T(0, 0, -22), offset: 0.8 }, T()] },
      { part: 'aura', frames: [{ opacity: 0.7 }, { opacity: 1, offset: 0.3 }, { opacity: 0.7 }] },
    ],
  },
  defeated: {
    duration: 2400,
    easing: EASE.inOut,
    tracks: [
      {
        part: 'body',
        frames: [T(), { ...T(-7, 0, -3), offset: 0.08 }, { ...T(7, 0, 3), offset: 0.16 }, { ...T(-5, 0, -2), offset: 0.24 }, { ...T(0, 0, 0), offset: 0.32 }, T(0, 34, -6, 0.86, 0.84)],
      },
      { part: 'head', frames: [T(), { ...T(0, 0, 0), offset: 0.32 }, T(0, 8, 16)] },
      { part: 'eyes', frames: [{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0.12 }] },
      { part: 'lids', frames: [{ transform: 'scaleY(0)' }, { transform: 'scaleY(0)', offset: 0.45 }, { transform: 'scaleY(0.92)' }] },
      { part: 'brows', frames: [T(), T(0, -3, 0)] },
      { part: 'jaw', frames: [T(), { ...T(0, 0, 0, 1, 1.8), offset: 0.1 }, T(0, 0, 0, 1, 0.8)] },
      { part: 'armL', frames: [T(), T(0, 0, 20)] },
      { part: 'armR', frames: [T(), T(0, 0, -20)] },
      { part: 'tail', frames: [T(), T(0, 6, 18)] },
      { part: 'aura', frames: [{ opacity: 0.8 }, { opacity: 0 }] },
      {
        part: 'extra',
        easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)',
        frames: [{ opacity: 1, ...T() }, { opacity: 1, ...T(-8, -22, -20), offset: 0.3 }, { opacity: 0, ...T(70, 200, 150) }],
      },
    ],
  },
};

// ---------------------------------------------------------------- drawings
interface Ids {
  glow: string;
}

/** Glowing irises (shared look): a soft blur of the same shape behind the shape. */
const Glow = ({ g, children }: { g: string; children: React.ReactNode }) => <g filter={`url(#${g})`}>{children}</g>;

function Owl({ glow }: Ids) {
  const FEATH = '#4a3a2e',
    DARK = '#2e231b',
    FACE = '#e1cfac';
  return (
    <>
      <path d="M8 236 L232 228 L234 242 L10 250Z" fill="#3b2a1e" {...L} />
      <g data-part="body" style={pv('50% 100%')}>
        <path data-part="armL" style={pv('85% 8%')} d="M72 120 C34 130 20 186 32 234 L44 214 L50 234 L60 210 L68 230 C80 196 86 160 86 128Z" fill={DARK} {...L} />
        <path data-part="armR" style={pv('15% 8%')} d="M168 120 C206 130 220 186 208 234 L196 214 L190 234 L180 210 L172 230 C160 196 154 160 154 128Z" fill={DARK} {...L} />
        <path d="M120 100 C168 100 182 150 176 190 C170 226 148 238 120 238 C92 238 70 226 64 190 C58 150 72 100 120 100Z" fill={FEATH} {...L} />
        <path d="M120 132 C150 132 158 168 152 196 C146 222 132 230 120 230 C108 230 94 222 88 196 C82 168 90 132 120 132Z" fill="#b9a27e" stroke={INK} strokeWidth="2" />
        <g fill={DARK}>
          {[[104, 150], [124, 146], [140, 160], [98, 172], [118, 168], [136, 182], [108, 192], [128, 204], [114, 214]].map(([x, y], i) => (
            <path key={i} d={`M${x} ${y} l3 5 l3 -5z`} />
          ))}
        </g>
        <g fill="none" stroke="#d8d0bd" strokeWidth="3.5" strokeLinecap="round">
          <path d="M98 228 q-5 8 -11 10 M106 230 q0 9 -4 13 M114 229 q4 8 2 13" />
          <path d="M126 229 q-2 8 2 13 M134 230 q0 9 4 13 M142 228 q5 8 11 10" />
        </g>
        <g data-part="head" style={pv('50% 88%')}>
          <path d="M70 62 L54 18 L90 52Z" fill={DARK} {...L} />
          <path d="M170 62 L186 18 L150 52Z" fill={DARK} {...L} />
          <path d="M120 32 C170 32 190 62 186 96 C182 126 156 140 120 140 C84 140 58 126 54 96 C50 62 70 32 120 32Z" fill={FEATH} {...L} />
          <path d="M120 60 C136 42 172 44 174 80 C176 112 150 130 120 134 C90 130 64 112 66 80 C68 44 104 42 120 60Z" fill={FACE} stroke={INK} strokeWidth="2.5" />
          <path d="M120 60 C136 42 172 44 174 80 C176 112 150 130 120 134 C90 130 64 112 66 80 C68 44 104 42 120 60Z" fill="none" stroke="#a88b62" strokeWidth="6" opacity="0.45" transform="translate(120 88) scale(0.9) translate(-120 -88)" />
          <g data-part="eyes">
            <path d="M78 86 Q96 72 113 93 Q96 103 78 86Z" fill="#140c06" />
            <path d="M162 86 Q144 72 127 93 Q144 103 162 86Z" fill="#140c06" />
            <Glow g={glow}>
              <circle cx="99" cy="89" r="6.5" fill="#ffb020" />
              <circle cx="141" cy="89" r="6.5" fill="#ffb020" />
            </Glow>
          </g>
          <g data-part="pupils" style={pv('50% 50%')}>
            <circle cx="99" cy="89" r="2.6" fill={INK} />
            <circle cx="141" cy="89" r="2.6" fill={INK} />
          </g>
          <g data-part="lids" style={shut}>
            <path d="M76 86 Q96 70 115 93 L76 93Z" fill={FACE} stroke={INK} strokeWidth="2" />
            <path d="M164 86 Q144 70 125 93 L164 93Z" fill={FACE} stroke={INK} strokeWidth="2" />
          </g>
          <g data-part="brows" style={pv('50% 50%')} fill="none" stroke="#24180f" strokeWidth="7" strokeLinecap="round">
            <path d="M72 66 Q96 70 114 86" />
            <path d="M168 66 Q144 70 126 86" />
          </g>
          <path data-part="jaw" style={pv('50% 0%')} d="M113 110 Q120 128 127 110Z" fill="#6e4316" stroke={INK} strokeWidth="2" />
          <path d="M120 92 L108 104 Q114 116 120 126 Q126 116 132 104Z" fill="#d6a23e" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <g data-part="extra" style={pv('50% 50%')}>
            <circle cx="141" cy="89" r="15" fill="#ffffff14" stroke="#d9b25a" strokeWidth="3" />
            <path d="M134 80 L140 88 L136 96" stroke="#fff8" strokeWidth="1.2" fill="none" />
            <path d="M155 95 Q166 116 150 134" stroke="#d9b25a" strokeWidth="1.5" fill="none" strokeDasharray="2 2" />
          </g>
        </g>
      </g>
    </>
  );
}

function Fox({ glow }: Ids) {
  const FUR = '#cf5f27',
    COAT = '#33183f',
    CREAM = '#f1e4cf';
  return (
    <>
      <g data-part="tail" style={pv('0% 100%')}>
        <path d="M150 226 C212 234 238 170 214 112 C204 146 188 172 158 184Z" fill={FUR} {...L} />
        <path d="M214 112 C224 130 222 150 214 162 C206 146 206 128 214 112Z" fill={CREAM} {...L} strokeWidth="2" />
      </g>
      <g data-part="body" style={pv('50% 100%')}>
        <path d="M120 126 C160 126 178 160 180 200 L184 246 L56 246 L60 200 C62 160 80 126 120 126Z" fill={COAT} {...L} />
        <path d="M120 130 L98 160 L120 214 L142 160Z" fill={CREAM} stroke={INK} strokeWidth="2" />
        <path d="M112 146 L120 156 L128 146 L124 176 L116 176Z" fill="#9e1b2e" stroke={INK} strokeWidth="1.5" />
        <path d="M98 160 L82 136 L120 130 M142 160 L158 136 L120 130" fill="none" stroke="#5a2a6e" strokeWidth="4" />
        <circle cx="132" cy="196" r="3" fill="#d9b25a" />
        <circle cx="132" cy="212" r="3" fill="#d9b25a" />
        <g data-part="armL" style={pv('90% 10%')}>
          <path d="M74 146 C50 166 50 198 72 212 L86 198 C74 190 74 174 86 160Z" fill={COAT} {...L} />
          <circle cx="76" cy="210" r="10" fill={FUR} {...L} strokeWidth="2" />
          <g data-part="extra" style={pv('50% 0%')}>
            <path d="M80 214 Q78 226 76 232" stroke="#d9b25a" strokeWidth="2" fill="none" />
            <circle cx="76" cy="240" r="9" fill="#e8c46a" stroke={INK} strokeWidth="2" />
            <path d="M76 240 L76 234 M76 240 L80 242" stroke={INK} strokeWidth="1.5" />
          </g>
        </g>
        <g data-part="armR" style={pv('10% 10%')}>
          <path d="M166 146 C192 156 204 184 192 204 L178 196 C184 182 180 170 162 160Z" fill={COAT} {...L} />
          <circle cx="188" cy="204" r="10" fill={FUR} {...L} strokeWidth="2" />
          <path d="M184 212 l-2 7 M190 213 l0 7 M195 210 l3 6" stroke={INK} strokeWidth="2" />
        </g>
        <g data-part="head" style={pv('50% 90%')}>
          <path d="M80 70 L62 8 L110 50Z" fill={FUR} {...L} />
          <path d="M160 70 L178 8 L130 50Z" fill={FUR} {...L} />
          <path d="M80 60 L70 24 L98 50Z M160 60 L170 24 L142 50Z" fill="#3b0f12" />
          <path d="M120 40 C162 40 180 70 176 98 L150 138 L120 150 L90 138 L64 98 C60 70 78 40 120 40Z" fill={FUR} {...L} />
          <path d="M64 98 C84 108 100 118 112 146 L90 138Z M176 98 C156 108 140 118 128 146 L150 138Z" fill={CREAM} />
          <path d="M102 110 Q120 100 138 110 L126 144 L114 144Z" fill={CREAM} />
          <g data-part="eyes">
            <path d="M80 86 Q98 74 112 92 Q96 98 80 86Z" fill="#0d1a0a" />
            <path d="M160 86 Q142 74 128 92 Q144 98 160 86Z" fill="#0d1a0a" />
            <Glow g={glow}>
              <circle cx="100" cy="88" r="5.5" fill="#8dff5a" />
              <circle cx="140" cy="88" r="5.5" fill="#8dff5a" />
            </Glow>
          </g>
          <g data-part="pupils" style={pv('50% 50%')}>
            <ellipse cx="100" cy="88" rx="1.4" ry="5" fill={INK} />
            <ellipse cx="140" cy="88" rx="1.4" ry="5" fill={INK} />
          </g>
          <g data-part="lids" style={shut}>
            <path d="M78 86 Q98 70 114 93 L78 93Z M162 86 Q142 70 126 93 L162 93Z" fill={FUR} stroke={INK} strokeWidth="2" />
          </g>
          <g data-part="brows" style={pv('50% 50%')} stroke={INK} strokeWidth="5" strokeLinecap="round">
            <path d="M80 72 L112 86" />
            <path d="M160 72 L128 86" />
          </g>
          <g data-part="jaw" style={pv('50% 0%')}>
            <path d="M100 128 Q120 140 140 126 Q122 152 100 128Z" fill="#2a0a0d" stroke={INK} strokeWidth="2" />
            <path d="M106 131 l3 6 l3 -5 M128 131 l3 5 l3 -6" fill="#fff" stroke="#fff" strokeWidth="1" />
          </g>
          <ellipse cx="120" cy="112" rx="7" ry="5" fill={INK} />
          <path d="M120 117 L120 126" stroke={INK} strokeWidth="2" />
        </g>
      </g>
    </>
  );
}

function Maestro({ glow }: Ids) {
  return (
    <>
      <path data-part="tail" style={pv('50% 0%')} d="M62 122 C28 170 28 222 38 248 L202 248 C212 222 212 170 178 122Z" fill="#7a1030" {...L} />
      <g data-part="body" style={pv('50% 100%')}>
        <path d="M120 118 C152 118 168 140 170 170 L174 246 L66 246 L70 170 C72 140 88 118 120 118Z" fill="#151022" {...L} />
        <path d="M120 120 L104 150 L120 206 L136 150Z" fill="#e9e4f2" stroke={INK} strokeWidth="2" />
        <path d="M108 134 L120 140 L132 134 L132 146 L120 140 L108 146Z" fill="#b0123c" stroke={INK} strokeWidth="1.5" />
        <path d="M104 150 L92 196 M136 150 L148 196" stroke="#2b2240" strokeWidth="3" />
        <g data-part="armL" style={pv('90% 10%')}>
          <path d="M80 138 C56 148 44 172 48 192 L62 190 C62 172 70 160 86 152Z" fill="#151022" {...L} />
          <path d="M44 190 l-10 16 M50 194 l-6 18 M56 194 l0 18 M62 192 l6 16" stroke="#e9e4f2" strokeWidth="5" strokeLinecap="round" />
          <circle cx="54" cy="192" r="9" fill="#e9e4f2" {...L} strokeWidth="2" />
        </g>
        <g data-part="armR" style={pv('0% 100%')}>
          <path d="M160 140 C186 132 200 110 196 90 L184 90 C184 108 172 122 154 128Z" fill="#151022" {...L} />
          <circle cx="190" cy="88" r="9" fill="#e9e4f2" {...L} strokeWidth="2" />
          <path d="M192 82 L226 30" stroke="#f3ecdb" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="226" cy="30" r="2.5" fill="#ff4d6d" />
        </g>
        <g data-part="head" style={pv('50% 90%')}>
          <path d="M120 50 C150 50 160 76 158 100 C156 126 140 140 120 140 C100 140 84 126 82 100 C80 76 90 50 120 50Z" fill="#e8e2f0" {...L} />
          <path d="M120 50 C150 50 160 76 158 100 C156 126 140 140 120 140 L122 116 L118 92Z" fill="#1d1530" stroke="#d9b25a" strokeWidth="2" />
          <g data-part="eyes">
            <ellipse cx="102" cy="92" rx="12" ry="9" fill="#1a0b12" />
            <path d="M128 90 L152 84 L148 98 L130 98Z" fill="#000" />
            <Glow g={glow}>
              <circle cx="103" cy="93" r="4.5" fill="#ff3b4e" />
              <circle cx="141" cy="92" r="3.5" fill="#ff3b4e" />
            </Glow>
          </g>
          <g data-part="pupils" style={pv('50% 50%')}>
            <circle cx="103" cy="93" r="1.6" fill="#fff" />
            <circle cx="141" cy="92" r="1.3" fill="#fff" />
          </g>
          <g data-part="lids" style={shut}>
            <path d="M89 84 L115 84 L115 102 L89 102Z" fill="#e8e2f0" stroke={INK} strokeWidth="2" />
            <path d="M126 82 L154 82 L154 100 L126 100Z" fill="#1d1530" stroke={INK} strokeWidth="2" />
          </g>
          <g data-part="brows" style={pv('50% 50%')} stroke={INK} strokeWidth="4.5" strokeLinecap="round">
            <path d="M88 76 L116 86" />
            <path d="M156 74 L128 84" stroke="#d9b25a" />
          </g>
          <g data-part="jaw" style={pv('50% 0%')}>
            <path d="M96 114 Q120 126 144 112 Q122 140 96 114Z" fill="#1a0b12" stroke={INK} strokeWidth="2" />
            <path d="M102 118 L102 124 M110 121 L110 128 M118 122 L118 130 M126 122 L126 129 M134 119 L134 126" stroke="#e8e2f0" strokeWidth="2" />
          </g>
          <g data-part="extra" style={pv('50% 100%')}>
            <g transform="rotate(-7 120 40)">
              <path d="M80 58 L160 58 L158 50 L146 48 L144 4 L96 4 L94 48 L82 50Z" fill="#120d1f" {...L} />
              <path d="M95 38 L145 38 L145 46 L95 46Z" fill="#7a1030" />
            </g>
          </g>
        </g>
      </g>
    </>
  );
}

function Octopus({ glow }: Ids) {
  const SKIN = '#7d3aa0',
    HEAD = '#8e44b5';
  const tent = (d: string, key?: string) => (
    <g key={key}>
      <path d={d} fill="none" stroke={INK} strokeWidth="21" strokeLinecap="round" />
      <path d={d} fill="none" stroke={SKIN} strokeWidth="15" strokeLinecap="round" />
      <path d={d} fill="none" stroke="#d7a6ef" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 9" transform="translate(2 3)" />
    </g>
  );
  return (
    <>
      <g data-part="tail" style={pv('50% 0%')}>
        {['M100 196 C86 228 54 240 40 220 C32 206 46 196 56 206', 'M112 204 C108 236 92 248 76 242', 'M128 204 C132 236 148 248 164 242', 'M140 196 C154 228 186 240 200 220 C208 206 194 196 184 206'].map((d) => tent(d, d))}
      </g>
      <g data-part="body" style={pv('50% 100%')}>
        <path d="M120 116 C156 116 166 150 160 182 C156 204 140 212 120 212 C100 212 84 204 80 182 C74 150 84 116 120 116Z" fill={SKIN} {...L} />
        <path d="M90 140 L120 172 L150 140 L156 200 Q120 214 84 200Z" fill="#e6edf0" stroke={INK} strokeWidth="2" />
        <path d="M120 172 L120 206" stroke={INK} strokeWidth="2" />
        <circle cx="110" cy="186" r="2.5" fill={INK} />
        <g data-part="armL" style={pv('100% 100%')}>
          {tent('M88 150 C58 142 44 112 56 84')}
          <rect x="48" y="58" width="12" height="30" rx="5" fill="#bff7ff55" stroke={INK} strokeWidth="2" transform="rotate(-12 54 73)" />
          <Glow g={glow}>
            <rect x="50" y="72" width="8" height="14" rx="4" fill="#3dffb0" transform="rotate(-12 54 73)" />
          </Glow>
        </g>
        <g data-part="armR" style={pv('0% 100%')}>{tent('M152 150 C188 150 204 120 190 100 C180 88 166 98 174 108')}</g>
        <g data-part="head" style={pv('50% 95%')}>
          <path d="M120 8 C176 8 192 60 180 96 C172 118 150 128 120 128 C90 128 68 118 60 96 C48 60 64 8 120 8Z" fill={HEAD} {...L} />
          <g fill="#a95ad0">
            <circle cx="96" cy="34" r="6" />
            <circle cx="146" cy="28" r="8" />
            <circle cx="160" cy="58" r="4" />
            <circle cx="82" cy="58" r="4" />
          </g>
          <path d="M58 86 L182 86" stroke="#3a2a1a" strokeWidth="8" />
          <g data-part="eyes">
            <circle cx="96" cy="86" r="17" fill="#06242a" stroke="#c9a24a" strokeWidth="5" />
            <circle cx="144" cy="86" r="17" fill="#06242a" stroke="#c9a24a" strokeWidth="5" />
            <Glow g={glow}>
              <circle cx="96" cy="88" r="8" fill="#3dffe0" />
              <circle cx="144" cy="88" r="8" fill="#3dffe0" />
            </Glow>
          </g>
          <g data-part="pupils" style={pv('50% 50%')}>
            <rect x="90" y="86.5" width="12" height="3.5" rx="1.5" fill={INK} />
            <rect x="138" y="86.5" width="12" height="3.5" rx="1.5" fill={INK} />
          </g>
          <g data-part="lids" style={shut}>
            <path d="M80 72 L112 72 L112 104 L80 104Z M128 72 L160 72 L160 104 L128 104Z" fill={HEAD} stroke={INK} strokeWidth="2" />
          </g>
          <g data-part="brows" style={pv('50% 50%')} stroke="#4a1a66" strokeWidth="7" strokeLinecap="round">
            <path d="M74 60 L112 72" />
            <path d="M166 60 L128 72" />
          </g>
          <path data-part="jaw" style={pv('50% 0%')} d="M106 110 Q120 104 134 110 Q120 124 106 110Z" fill="#2a0a2e" stroke={INK} strokeWidth="2" />
          <g data-part="extra" style={pv('50% 50%')}>
            <path d="M120 8 C122 -2 132 -4 134 4" fill="none" stroke={INK} strokeWidth="3" />
          </g>
        </g>
      </g>
    </>
  );
}

function Bear({ glow }: Ids) {
  const FUR = '#7a4e2e',
    COAT = '#6a1620';
  return (
    <>
      <g data-part="body" style={pv('50% 100%')}>
        <path d="M120 114 C178 114 206 140 210 186 L214 246 L26 246 L30 186 C34 140 62 114 120 114Z" fill={COAT} {...L} />
        <path d="M120 118 L94 160 L120 206 L146 160Z" fill="#6b4428" stroke={INK} strokeWidth="2" />
        <path d="M30 210 L210 210 L212 226 L28 226Z" fill="#2a1a12" stroke={INK} strokeWidth="2" />
        <rect x="108" y="206" width="24" height="24" rx="3" fill="#d9b25a" stroke={INK} strokeWidth="2" />
        <path d="M60 150 L64 200 M180 150 L176 200" stroke="#d9b25a" strokeWidth="3" strokeDasharray="1 10" strokeLinecap="round" />
        <g data-part="armL" style={pv('80% 5%')}>
          <path d="M44 146 C22 176 22 208 38 222 L58 216 C48 200 50 180 62 164Z" fill={COAT} {...L} />
          <circle cx="44" cy="224" r="15" fill={FUR} {...L} />
          <path d="M36 220 l0 8 M44 218 l0 10 M52 220 l0 8" stroke={INK} strokeWidth="2" />
        </g>
        <g data-part="armR" style={pv('20% 5%')}>
          <path d="M196 146 C218 176 218 208 202 222 L182 216 C192 200 190 180 178 164Z" fill={COAT} {...L} />
          <rect x="186" y="214" width="26" height="12" rx="3" fill="#2a1a12" stroke={INK} strokeWidth="2" />
          <path d="M199 226 L199 238 C199 256 176 256 174 240" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
          <path d="M199 226 L199 238 C199 256 176 256 174 240" fill="none" stroke="#c8ccd6" strokeWidth="4" strokeLinecap="round" />
        </g>
        <g data-part="head" style={pv('50% 90%')}>
          <circle cx="74" cy="52" r="18" fill={FUR} {...L} />
          <circle cx="166" cy="52" r="18" fill={FUR} {...L} />
          <path d="M120 34 C168 34 184 68 180 100 C176 128 152 140 120 140 C88 140 64 128 60 100 C56 68 72 34 120 34Z" fill={FUR} {...L} />
          <path d="M120 96 C142 96 150 112 146 126 C140 138 100 138 94 126 C90 112 98 96 120 96Z" fill="#c9a27a" stroke={INK} strokeWidth="2" />
          <path d="M60 72 Q120 54 180 66" fill="none" stroke={INK} strokeWidth="3" />
          <g data-part="eyes">
            <path d="M78 74 L110 80 L106 98 L82 96Z" fill="#111" stroke={INK} strokeWidth="2" />
            <path d="M130 84 Q146 74 160 86 Q146 94 130 84Z" fill="#160505" />
            <Glow g={glow}>
              <circle cx="146" cy="85" r="5" fill="#ff3a2a" />
            </Glow>
          </g>
          <g data-part="pupils" style={pv('50% 50%')}>
            <circle cx="146" cy="85" r="1.8" fill={INK} />
          </g>
          <g data-part="lids" style={shut}>
            <path d="M128 76 L162 76 L162 94 L128 94Z" fill={FUR} stroke={INK} strokeWidth="2" />
          </g>
          <path d="M152 64 L140 104" stroke="#e7a58f" strokeWidth="3" />
          <path d="M142 74 l8 3 M140 84 l8 3 M138 94 l8 3" stroke="#e7a58f" strokeWidth="1.5" />
          <g data-part="brows" style={pv('50% 50%')} stroke="#2a1a10" strokeWidth="6" strokeLinecap="round">
            <path d="M76 68 L110 76" />
            <path d="M164 70 L130 80" />
          </g>
          <path d="M110 100 L130 100 L120 112Z" fill={INK} />
          <g data-part="jaw" style={pv('50% 0%')}>
            <path d="M102 120 Q120 128 138 120 Q120 142 102 120Z" fill="#2a0a08" stroke={INK} strokeWidth="2" />
            <path d="M106 121 l3 8 l3 -7 M128 122 l3 7 l3 -8" fill="#fff" stroke={INK} strokeWidth="1" />
          </g>
          <g data-part="extra" style={pv('50% 100%')}>
            <path d="M44 50 C66 6 174 6 196 50 C164 38 142 42 120 30 C98 42 76 38 44 50Z" fill="#18121f" {...L} />
            <path d="M44 50 C76 38 98 42 120 30 C142 42 164 38 196 50" fill="none" stroke="#d9b25a" strokeWidth="2.5" />
            <circle cx="120" cy="22" r="6" fill="#efe8da" />
            <path d="M116 30 L124 30 M117 21 l1 1 M123 21 l-1 1" stroke={INK} strokeWidth="1.5" />
          </g>
        </g>
      </g>
    </>
  );
}

function Dragon({ glow }: Ids) {
  const SCALE = '#7d2222',
    DARK = '#3a1414';
  return (
    <>
      <path data-part="armL" style={pv('100% 80%')} d="M92 124 L18 58 L28 100 L4 110 L28 140 L12 170 L60 160 L84 178Z" fill={DARK} {...L} />
      <path data-part="armR" style={pv('0% 80%')} d="M148 124 L222 58 L212 100 L236 110 L212 140 L228 170 L180 160 L156 178Z" fill={DARK} {...L} />
      <path d="M28 100 L84 140 M28 140 L84 150 M212 100 L156 140 M212 140 L156 150" stroke="#5a2020" strokeWidth="2" />
      <path data-part="tail" style={pv('0% 50%')} d="M150 228 C200 240 226 220 220 190 L238 180 L214 170 C214 198 190 212 156 210Z" fill="#5a1a1a" {...L} />
      <g data-part="body" style={pv('50% 100%')}>
        <path d="M120 118 C158 118 172 160 168 200 C164 232 146 246 120 246 C94 246 76 232 72 200 C68 160 82 118 120 118Z" fill={SCALE} {...L} />
        <path d="M120 140 C138 140 146 170 144 200 C142 226 132 238 120 238 C108 238 98 226 96 200 C94 170 102 140 120 140Z" fill="#d99a4a" stroke={INK} strokeWidth="2" />
        <path d="M100 160 L140 160 M98 180 L142 180 M98 200 L142 200 M102 220 L138 220" stroke="#8a4f1e" strokeWidth="2" />
        <g data-part="head" style={pv('50% 95%')}>
          <path d="M86 54 C70 32 60 14 38 6 C54 28 62 46 72 66Z" fill="#d8c9a8" {...L} />
          <path d="M154 54 C170 32 180 14 202 6 C186 28 178 46 168 66Z" fill="#d8c9a8" {...L} />
          <path d="M120 30 C160 30 176 60 172 90 C170 112 156 124 150 134 L90 134 C84 124 70 112 68 90 C64 60 80 30 120 30Z" fill={SCALE} {...L} />
          <path d="M92 100 L148 100 L144 136 Q120 148 96 136Z" fill="#8f2a2a" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="110" cy="110" rx="3" ry="4" fill={INK} />
          <ellipse cx="130" cy="110" rx="3" ry="4" fill={INK} />
          <g data-part="eyes">
            <Glow g={glow}>
              <path d="M78 76 Q96 64 112 82 Q94 88 78 76Z" fill="#ffcf3a" />
              <path d="M162 76 Q144 64 128 82 Q146 88 162 76Z" fill="#ffcf3a" />
            </Glow>
            <path d="M78 76 Q96 64 112 82 Q94 88 78 76Z M162 76 Q144 64 128 82 Q146 88 162 76Z" fill="none" stroke={INK} strokeWidth="2" />
          </g>
          <g data-part="pupils" style={pv('50% 50%')}>
            <ellipse cx="96" cy="77" rx="2" ry="7" fill={INK} />
            <ellipse cx="144" cy="77" rx="2" ry="7" fill={INK} />
          </g>
          <g data-part="lids" style={shut}>
            <path d="M76 70 L114 70 L114 86 L76 86Z M126 70 L164 70 L164 86 L126 86Z" fill={SCALE} stroke={INK} strokeWidth="2" />
          </g>
          <g data-part="brows" style={pv('50% 50%')} stroke="#3a0e0e" strokeWidth="7" strokeLinecap="round">
            <path d="M72 62 L112 74" />
            <path d="M168 62 L128 74" />
          </g>
          <g data-part="jaw" style={pv('50% 0%')}>
            <path d="M98 132 Q120 146 142 132 L140 140 Q120 158 100 140Z" fill="#3a0e0e" stroke={INK} strokeWidth="2" />
            <path d="M104 134 l3 9 l3 -8 M130 135 l3 8 l3 -9" fill="#fff" stroke={INK} strokeWidth="1" />
          </g>
          <g data-part="extra" style={pv('50% 100%')}>
            <path d="M96 36 L100 14 L110 28 L120 6 L130 28 L140 14 L144 36Z" fill="#e3b341" {...L} strokeWidth="2.5" />
            <circle cx="120" cy="26" r="3" fill="#ff3a2a" />
          </g>
        </g>
      </g>
    </>
  );
}

// ---------------------------------------------------------------- catalogue
export interface BossDef {
  id: BossId;
  /** The level it guards (its medal shows it). */
  level: 1 | 2 | 3 | 4 | 5 | 6;
  /** Where the level medal is pinned (on the chest). */
  medalAt: [number, number];
  name: string;
  /** Where it lives: the level's trail leads there. */
  lair: string;
  /** One line on who it is. */
  who: string;
  glow: string;
  voice: Voice;
  lines: { intro: string; gloat: string; hurt: string; defeated: string };
  Draw: (p: Ids) => React.ReactElement;
}

export const BOSS_DEFS: BossDef[] = [
  {
    id: 'owl',
    level: 1,
    medalAt: [146, 158],
    name: 'Grimhoot',
    lair: 'The Old Barn',
    who: 'A barn owl who hoards every map and date in his hayloft. Bronze.',
    glow: '#ffb020',
    voice: { base: 150, wave: 'triangle', lp: 900, step: 0.25 },
    lines: {
      intro: "Another little mouse, climbing up to my loft. You think you're clever? I've swallowed cleverer things than you.",
      gloat: 'Hoo-hoo-hoo! Back down the ladder, little one.',
      hurt: 'Hrrk! A lucky guess…',
      defeated: 'No… NO! This barn… was… MINE…',
    },
    Draw: Owl,
  },
  {
    id: 'fox',
    level: 2,
    medalAt: [98, 188],
    name: 'Madame Renard',
    lair: 'The Clocktower',
    who: 'A fox who stole every date in history and hides them in her clocktower. Silver.',
    glow: '#8dff5a',
    voice: { base: 330, wave: 'sawtooth', lp: 2200, step: 0.35 },
    lines: {
      intro: "Tick… tock. I stole every date in history, darling. You'll never get them back.",
      gloat: 'Too slow. Time is mine.',
      hurt: 'Hmph. Beginner’s luck, chéri.',
      defeated: 'Impossible! I never… forget…',
    },
    Draw: Fox,
  },
  {
    id: 'maestro',
    level: 3,
    medalAt: [94, 172],
    name: 'The Maestro',
    lair: 'The Haunted Opera',
    who: 'A phantom conductor who traps pictures and songs in his opera house. Gold.',
    glow: '#ff3b4e',
    voice: { base: 240, wave: 'square', lp: 1500, step: 0.3 },
    lines: {
      intro: "Welcome to my opera. Tonight's tragedy is called: You. Curtain up!",
      gloat: 'Bravo! A magnificent failure.',
      hurt: 'A wrong note… in MY opera?',
      defeated: 'The music… stops…?',
    },
    Draw: Maestro,
  },
  {
    id: 'octopus',
    level: 4,
    medalAt: [144, 186],
    name: 'Dr. Octavia',
    lair: 'The Sunken Lab',
    who: 'A mad scientist octopus who experiments on patterns in a lab at the bottom of the sea. Platinum.',
    glow: '#3dffe0',
    voice: { base: 420, wave: 'sine', lp: 3000, step: 0.4, wobble: true },
    lines: {
      intro: 'Down here, nobody hears you guess wrong. Eight arms. Eight answers. Zero chance.',
      gloat: 'Pattern detected: you lose.',
      hurt: 'Fascinating. And annoying.',
      defeated: 'My experiment… ruined!',
    },
    Draw: Octopus,
  },
  {
    id: 'bear',
    level: 5,
    medalAt: [80, 168],
    name: 'Captain Atlas',
    lair: 'The Pirate Ship',
    who: 'A pirate bear who claims every coast and capital on his charts. Diamond.',
    glow: '#ff3a2a',
    voice: { base: 95, wave: 'sawtooth', lp: 700, step: 0.2 },
    lines: {
      intro: 'Every coast, every capital, every sea: MINE. Walk the plank, landlubber.',
      gloat: 'Man overboard! Har har!',
      hurt: 'Arrgh! A cannonball to the pride!',
      defeated: 'Sunk… by a quizzer…',
    },
    Draw: Bear,
  },
  {
    id: 'dragon',
    level: 6,
    medalAt: [148, 168],
    name: 'The Grandmaster',
    lair: 'The Volcano',
    who: 'The dragon behind them all, sitting on a hoard of everything there is to know. Final boss.',
    glow: '#ffcf3a',
    voice: { base: 70, wave: 'sawtooth', lp: 500, step: 0.15, rumble: true },
    lines: {
      intro: 'So. You beat my servants. Now kneel before everything I know.',
      gloat: 'Burn, little scholar.',
      hurt: 'You… DARE?',
      defeated: '…The fire… goes out.',
    },
    Draw: Dragon,
  },
];

export const bossDef = (id: BossId) => BOSS_DEFS.find((b) => b.id === id)!;

/** A boss, alive. Change `mood` to play a clip; `replay` replays the same clip. */
export function BossRig({ id, mood = 'idle', size = 220, replay = 0 }: { id: BossId; mood?: BossMood; size?: number; replay?: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const player = useRef<Player | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const def = bossDef(id);
  useEffect(() => {
    if (!ref.current) return;
    player.current = new Player(ref.current, BOSS_RIG);
    return () => player.current?.stop();
  }, [id]);
  useEffect(() => {
    void player.current?.play(mood);
  }, [mood, replay, id]);
  const glow = `g${uid}`;
  return (
    <svg ref={ref} viewBox="0 0 240 260" width={size} height={(size * 260) / 240} className={`rig boss-rig boss-${id}`} aria-label={def.name} overflow="visible">
      <defs>
        <filter id={glow} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="3.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id={`a${uid}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={def.glow} stopOpacity="0.42" />
          <stop offset="0.6" stopColor={def.glow} stopOpacity="0.1" />
          <stop offset="1" stopColor={def.glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse data-part="aura" style={pv('50% 50%')} cx="120" cy="120" rx="120" ry="125" fill={`url(#a${uid})`} />
      <ellipse cx="120" cy="250" rx="80" ry="8" fill="#000" opacity="0.35" />
      <def.Draw glow={glow} />
      {/* The level medal, pinned on the chest: moves with the body (same pivot as the body). */}
      <g data-part="body" style={{ transformBox: 'view-box', transformOrigin: '120px 246px' }}>
        <g data-medal><Medal level={def.level} x={def.medalAt[0]} y={def.medalAt[1] + 6} r={16} /></g>
      </g>
    </svg>
  );
}

/** Medal colours per level: [metal light, metal dark, ribbon]. */
export const MEDAL: Record<number, [string, string, string, string]> = {
  1: ['#f0b27a', '#9a5a2a', '#7a2a2a', 'BRONZE'],
  2: ['#f4f7fb', '#8e98a8', '#2a4a8a', 'SILVER'],
  3: ['#fff0a0', '#c9941a', '#8a1a2a', 'GOLD'],
  4: ['#e6fffb', '#6fb8b0', '#3a2a6a', 'PLATINUM'],
  5: ['#e8f8ff', '#5aaee0', '#1a3a6a', 'DIAMOND'],
  6: ['#ff9a7a', '#7a1010', '#111111', 'FINAL'],
};

/** The lair in the middle of each medal, drawn in a unit circle (radius ≈ 0.6): the level and its place are one thing. */
export function Emblem({ level }: { level: number }) {
  const k = { stroke: INK, strokeWidth: 0.06, strokeLinejoin: 'round' as const };
  switch (level) {
    case 1: // the red barn
      return (
        <g>
          <path d="M-0.44 0.4 L-0.44 -0.04 L-0.34 -0.26 L0 -0.46 L0.34 -0.26 L0.44 -0.04 L0.44 0.4Z" fill="#b8323a" {...k} />
          <path d="M-0.16 0.4 L-0.16 0.08 L0.16 0.08 L0.16 0.4 M-0.16 0.08 L0.16 0.4 M0.16 0.08 L-0.16 0.4" fill="none" stroke="#f4e9d8" strokeWidth="0.06" />
          <rect x="-0.08" y="-0.24" width="0.16" height="0.16" fill="#ffb020" stroke={INK} strokeWidth="0.04" />
        </g>
      );
    case 2: // the clock face
      return (
        <g>
          <circle r="0.5" fill="#efe6cc" {...k} />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * Math.PI) / 6;
            return <path key={i} d={`M${Math.sin(a) * 0.36} ${-Math.cos(a) * 0.36} L${Math.sin(a) * 0.44} ${-Math.cos(a) * 0.44}`} stroke={INK} strokeWidth={i % 3 ? 0.04 : 0.08} />;
          })}
          <path d="M0 0 L0 -0.3 M0 0 L0.22 0.06" stroke={INK} strokeWidth="0.08" strokeLinecap="round" />
          <circle r="0.06" fill="#c9a24a" />
        </g>
      );
    case 3: // the opera: a stage between red curtains
      return (
        <g>
          <path d="M-0.48 0.42 L-0.48 -0.2 Q0 -0.6 0.48 -0.2 L0.48 0.42Z" fill="#ffe9a8" {...k} />
          <path d="M-0.48 0.42 L-0.48 -0.2 Q-0.3 -0.42 -0.1 -0.46 Q-0.2 0 -0.14 0.42Z M0.48 0.42 L0.48 -0.2 Q0.3 -0.42 0.1 -0.46 Q0.2 0 0.14 0.42Z" fill="#b0123c" {...k} />
          <path d="M-0.08 0.1 Q0 -0.06 0.08 0.1 Q0.06 0.24 0 0.26 Q-0.06 0.24 -0.08 0.1Z" fill="#f4efe6" stroke={INK} strokeWidth="0.03" />
        </g>
      );
    case 4: // the sunken lab: a bubbling flask
      return (
        <g>
          <path d="M-0.1 -0.46 L0.1 -0.46 L0.1 -0.12 L0.38 0.36 Q0.4 0.44 0.32 0.44 L-0.32 0.44 Q-0.4 0.44 -0.38 0.36 L-0.1 -0.12Z" fill="#e6fffb" {...k} />
          <path d="M-0.27 0.18 L0.27 0.18 L0.36 0.38 Q0.36 0.42 0.3 0.42 L-0.3 0.42 Q-0.36 0.42 -0.36 0.38Z" fill="#3dffe0" />
          <circle cx="-0.05" cy="0.02" r="0.05" fill="#3dffe0" />
          <circle cx="0.06" cy="-0.16" r="0.04" fill="#3dffe0" />
        </g>
      );
    case 5: // the pirate ship
      return (
        <g>
          <path d="M0 -0.46 L0 0.18" stroke={INK} strokeWidth="0.06" />
          <path d="M0.04 -0.42 Q0.34 -0.2 0.04 0.12Z M-0.04 -0.3 Q-0.28 -0.12 -0.04 0.1Z" fill="#f4efe6" {...k} />
          <path d="M-0.46 0.16 L0.46 0.16 L0.32 0.4 L-0.32 0.4Z" fill="#7a4a2a" {...k} />
          <path d="M0 -0.46 L0.18 -0.42 L0 -0.38" fill="#111" />
        </g>
      );
    default: // the volcano
      return (
        <g>
          <path d="M-0.5 0.42 L-0.14 -0.24 L0.14 -0.24 L0.5 0.42Z" fill="#3a1a1a" {...k} />
          <path d="M-0.14 -0.24 L0.14 -0.24 L0.06 -0.02 L0.12 0.16 L-0.02 0.04 L-0.08 0.22 L-0.1 -0.06Z" fill="#ff5a1a" />
          <circle cx="-0.08" cy="-0.38" r="0.07" fill="#ff9a3a" />
          <circle cx="0.1" cy="-0.46" r="0.05" fill="#ffcf3a" />
        </g>
      );
  }
}

/** A level medal on a ribbon. Diamond gets a cut gem, the final boss a skull-black medal with a red core. */
export function Medal({ level, x, y, r = 11 }: { level: number; x: number; y: number; r?: number }) {
  const [hi, lo, ribbon] = MEDAL[level];
  const id = `medal-${level}`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={hi} />
          <stop offset="1" stopColor={lo} />
        </linearGradient>
      </defs>
      <path d={`M${-r * 0.7} ${-r * 2.1} L${-r * 0.15} ${-r * 0.6} L${r * 0.15} ${-r * 0.6} L${r * 0.7} ${-r * 2.1} L${r * 0.15} ${-r * 2.1} L0 ${-r * 1.2} L${-r * 0.15} ${-r * 2.1}Z`} fill={ribbon} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <circle r={r} fill={`url(#${id})`} stroke={INK} strokeWidth="2" />
      <circle r={r * 0.72} fill="none" stroke={lo} strokeWidth="1.2" opacity="0.8" />
      <circle r={r * 0.66} fill={level === 6 ? '#2a0a0a' : '#1d1630'} stroke={lo} strokeWidth="0.8" />
      <g transform={`scale(${r})`}>
        <Emblem level={level} />
      </g>
      <path d={`M${-r * 0.55} ${-r * 0.45} A ${r * 0.72} ${r * 0.72} 0 0 1 ${r * 0.2} ${-r * 0.7}`} stroke="#fff" strokeWidth="1.3" fill="none" opacity="0.7" />
    </g>
  );
}

/** A lair's medal on its own: the metal says the level, the picture in the middle says the place. */
export function MedalBadge({ level, size, spin }: { level: number; size: number; spin?: boolean }) {
  return (
    <svg viewBox="-24 -46 48 72" width={size * 0.67} height={size} className={spin ? 'medal-badge spin' : 'medal-badge'}>
      <Medal level={level} x={0} y={0} r={21} />
    </svg>
  );
}
