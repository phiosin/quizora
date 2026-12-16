/**
 * Player avatars: 16 climbers with attitude (gear, scars, a determined look), drawn with feet at (0, 0),
 * about 44 units tall. Same build for all: a body in their outfit colour and a head with its own character.
 */
export type AvatarId =
  | 'wolf'
  | 'raven'
  | 'panther'
  | 'boar'
  | 'shark'
  | 'croc'
  | 'gorilla'
  | 'rhino'
  | 'eagle'
  | 'bulldog'
  | 'rat'
  | 'tiger'
  | 'raptor'
  | 'robot'
  | 'ninja'
  | 'knight';

const INK = '#120d1f';
const L = { stroke: INK, strokeWidth: 2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

/** Determined eyes: almond whites, pupils, brows slanting down to the middle. */
function Eyes({ y = -27, gap = 4.5, iris = INK, brow = INK, w = 4.5 }: { y?: number; gap?: number; iris?: string; brow?: string; w?: number }) {
  return (
    <>
      {[-1, 1].map((s) => (
        <g key={s}>
          <path d={`M${s * (gap + w)} ${y} Q${s * (gap + w / 2)} ${y - 2.6} ${s * gap} ${y + 0.6} Q${s * (gap + w / 2)} ${y + 2} ${s * (gap + w)} ${y}Z`} fill="#fff" stroke={INK} strokeWidth="1" />
          <circle cx={s * (gap + w * 0.45)} cy={y + 0.2} r="1.4" fill={iris} />
          <path d={`M${s * (gap + w + 1)} ${y - 3.6} L${s * (gap - 0.5)} ${y - 1.6}`} stroke={brow} strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
    </>
  );
}

/** The body every climber shares: boots, legs, a torso in the outfit colour, a belt. */
function Body({ outfit, trim = '#2a2236' }: { outfit: string; trim?: string }) {
  return (
    <>
      <path d="M-6 0 L-6 -7 M6 0 L6 -7" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M-8.5 0 L-3.5 0 M3.5 0 L8.5 0" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M-11 -6 L-12 -16 Q-10 -20 0 -20 Q10 -20 12 -16 L11 -6Z" fill={outfit} {...L} />
      <path d="M-11 -9 L11 -9" stroke={trim} strokeWidth="2.5" />
      <path d="M-12 -16 L-15 -9 M12 -16 L15 -9" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M-12 -16 L-15 -9 M12 -16 L15 -9" stroke={outfit} strokeWidth="2.5" strokeLinecap="round" />
    </>
  );
}

const A: Record<AvatarId, { name: string; draw: React.ReactElement }> = {
  wolf: {
    name: 'Ash',
    draw: (
      <>
        <Body outfit="#2f4a3a" />
        <path d="M-14 -22 Q-15 -42 0 -44 Q15 -42 14 -22 Q0 -16 -14 -22Z" fill="#2f4a3a" {...L} />
        <path d="M-10 -34 L-8 -42 L-4 -36Z M10 -34 L8 -42 L4 -36Z" fill="#7d8594" {...L} />
        <path d="M-10 -32 Q0 -38 10 -32 L9 -22 L0 -16 L-9 -22Z" fill="#8a92a1" {...L} />
        <path d="M-4 -24 L0 -17 L4 -24 Q0 -26 -4 -24Z" fill="#d9dde4" />
        <circle cx="0" cy="-23" r="1.8" fill={INK} />
        <Eyes y={-28} gap={2.5} iris="#ffcf3a" />
      </>
    ),
  },
  raven: {
    name: 'Corvo',
    draw: (
      <>
        <Body outfit="#3a2a52" trim="#c9a24a" />
        <path d="M-14 -8 Q-16 -20 -10 -22 M14 -8 Q16 -20 10 -22" stroke="#3a2a52" strokeWidth="4" fill="none" />
        <circle cx="0" cy="-28" r="10" fill="#1c1a26" {...L} />
        <path d="M-3 -32 L-1 -40 L1 -34 L4 -41 L4 -33Z" fill="#1c1a26" {...L} />
        <path d="M-2 -26 L12 -23 L-2 -21Z" fill="#c9a24a" {...L} strokeWidth="1.5" />
        <Eyes y={-29} gap={2} iris="#a8e1ff" brow="#000" w={4} />
      </>
    ),
  },
  panther: {
    name: 'Shade',
    draw: (
      <>
        <Body outfit="#5a1f2a" />
        <circle cx="-8" cy="-35" r="3.5" fill="#24202e" {...L} />
        <circle cx="8" cy="-35" r="3.5" fill="#24202e" {...L} />
        <ellipse cx="0" cy="-27" rx="10.5" ry="9.5" fill="#24202e" {...L} />
        <path d="M-11 -32 Q0 -36 11 -32 L11 -29 Q0 -32 -11 -29Z" fill="#c22a3a" stroke={INK} strokeWidth="1" />
        <path d="M11 -31 L16 -34 L15 -29Z" fill="#c22a3a" />
        <Eyes y={-26} gap={2} iris="#8dff5a" brow="#000" />
        <path d="M-2 -21 L2 -21 L0 -19Z" fill="#000" />
        <path d="M-3 -18 Q0 -17 3 -18" stroke="#666" strokeWidth="1" fill="none" />
      </>
    ),
  },
  boar: {
    name: 'Tusk',
    draw: (
      <>
        <Body outfit="#5c4a2e" trim="#8a8f99" />
        <ellipse cx="0" cy="-27" rx="11" ry="10" fill="#7a5236" {...L} />
        <path d="M-11 -31 Q0 -42 11 -31 L11 -29 L-11 -29Z" fill="#8a8f99" {...L} />
        <path d="M0 -40 L0 -30" stroke="#5c616b" strokeWidth="1.5" />
        <ellipse cx="0" cy="-21" rx="5" ry="3.5" fill="#c98a6a" {...L} strokeWidth="1.5" />
        <circle cx="-1.5" cy="-21" r="0.8" fill={INK} />
        <circle cx="1.5" cy="-21" r="0.8" fill={INK} />
        <path d="M-5 -19 L-7 -24 M5 -19 L7 -24" stroke="#f2ead8" strokeWidth="2" strokeLinecap="round" />
        <Eyes y={-26} gap={3} />
      </>
    ),
  },
  shark: {
    name: 'Fin',
    draw: (
      <>
        <Body outfit="#2a3e5c" />
        <path d="M-2 -36 L4 -46 L6 -35Z" fill="#5d7690" {...L} />
        <ellipse cx="0" cy="-27" rx="11" ry="10" fill="#5d7690" {...L} />
        <path d="M-8 -24 Q0 -18 8 -24 Q0 -16 -8 -24Z" fill="#e8eef4" stroke={INK} strokeWidth="1" />
        <path d="M-7 -22 L8 -22" stroke={INK} strokeWidth="1.5" />
        <path d="M-5 -22 l1 2 l1 -2 l1 2 l1 -2 l1 2 l1 -2 l1 2 l1 -2 l1 2" stroke={INK} strokeWidth="0.8" fill="#fff" />
        <path d="M-11 -30 L11 -30 L10 -27 Q6 -25 2 -27 L-2 -27 Q-6 -25 -10 -27Z" fill="#111" stroke={INK} strokeWidth="1" />
        <path d="M-8 -29 L-5 -29" stroke="#6af" strokeWidth="1" />
      </>
    ),
  },
  croc: {
    name: 'Snap',
    draw: (
      <>
        <Body outfit="#a33a2a" />
        <path d="M-10 -24 Q-10 -36 0 -36 Q10 -36 10 -24 L14 -20 L-14 -20Z" fill="#4a7a3a" {...L} />
        <path d="M-12 -20 l2 -2 l2 2 l2 -2 l2 2 l2 -2 l2 2 l2 -2 l2 2 l2 -2 l2 2" stroke="#fff" strokeWidth="1.2" fill="none" />
        <path d="M-10 -32 Q0 -40 10 -32 L10 -30 L-10 -30Z" fill="#1f5a8a" {...L} />
        <path d="M-10 -31 L-17 -29 L-10 -29Z" fill="#1f5a8a" {...L} strokeWidth="1.5" />
        <Eyes y={-27} gap={2} iris="#e6c23a" />
      </>
    ),
  },
  gorilla: {
    name: 'Rocco',
    draw: (
      <>
        <Body outfit="#3a3a3a" trim="#e8b64c" />
        <ellipse cx="0" cy="-27" rx="11.5" ry="11" fill="#2b2830" {...L} />
        <ellipse cx="0" cy="-23" rx="7" ry="5.5" fill="#6e6476" {...L} strokeWidth="1.5" />
        <path d="M-2 -25 L-1 -24 M2 -25 L1 -24" stroke={INK} strokeWidth="1.2" />
        <path d="M-3 -20 Q0 -19 3 -20" stroke={INK} strokeWidth="1" fill="none" />
        <path d="M-11.5 -33 Q0 -36 11.5 -33 L11.5 -30 Q0 -33 -11.5 -30Z" fill="#e8b64c" stroke={INK} strokeWidth="1" />
        <Eyes y={-28.5} gap={2} iris="#7a3a1a" brow="#000" w={4} />
      </>
    ),
  },
  rhino: {
    name: 'Tank',
    draw: (
      <>
        <Body outfit="#4e5a2e" />
        <ellipse cx="0" cy="-27" rx="11" ry="10" fill="#8a8e96" {...L} />
        <path d="M-2 -24 L1 -36 L4 -24Z" fill="#e8e2d0" {...L} strokeWidth="1.5" />
        <path d="M-9 -37 L-6 -33 M9 -37 L6 -33" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d="M-12 -33 L12 -33" stroke="#3a2a1a" strokeWidth="2.5" />
        <circle cx="-5" cy="-34" r="3" fill="#7fd4ff" stroke={INK} strokeWidth="1.5" />
        <circle cx="5" cy="-34" r="3" fill="#7fd4ff" stroke={INK} strokeWidth="1.5" />
        <Eyes y={-28} gap={5} w={3.5} />
        <path d="M-4 -20 Q0 -18 4 -20" stroke={INK} strokeWidth="1.2" fill="none" />
      </>
    ),
  },
  eagle: {
    name: 'Vega',
    draw: (
      <>
        <Body outfit="#6a4a2a" trim="#d9b25a" />
        <ellipse cx="0" cy="-27" rx="10" ry="10" fill="#f2ead8" {...L} />
        <path d="M-3 -26 Q6 -27 7 -21 Q3 -22 -1 -22Z" fill="#e3b341" {...L} strokeWidth="1.5" />
        <path d="M-10 -33 Q0 -38 10 -33" stroke="#5a3a1a" strokeWidth="3" fill="none" />
        <circle cx="-4.5" cy="-35" r="3.2" fill="#c9a24a" stroke={INK} strokeWidth="1.3" />
        <circle cx="4.5" cy="-35" r="3.2" fill="#c9a24a" stroke={INK} strokeWidth="1.3" />
        <circle cx="-4.5" cy="-35" r="1.8" fill="#9fe3ff" />
        <circle cx="4.5" cy="-35" r="1.8" fill="#9fe3ff" />
        <Eyes y={-28} gap={2} iris="#e3b341" />
      </>
    ),
  },
  bulldog: {
    name: 'Bruno',
    draw: (
      <>
        <Body outfit="#2a2a46" />
        <path d="M-11 -20 L11 -20" stroke={INK} strokeWidth="4" />
        <path d="M-9 -20 l1.5 -3 l1.5 3 M-3 -20 l1.5 -3 l1.5 3 M3 -20 l1.5 -3 l1.5 3 M7 -20 l1.5 -3 l1.5 3" fill="#ccd" stroke="#ccd" strokeWidth="0.8" />
        <path d="M-12 -33 L-15 -26 L-9 -30Z M12 -33 L15 -26 L9 -30Z" fill="#8a6a4a" {...L} />
        <path d="M-11 -30 Q-12 -38 0 -38 Q12 -38 11 -30 Q12 -20 0 -21 Q-12 -20 -11 -30Z" fill="#c9a27a" {...L} />
        <path d="M-6 -22 Q0 -26 6 -22 L5 -20 L-5 -20Z" fill="#8a6a4a" />
        <path d="M-4 -21 l1 -2 M4 -21 l-1 -2" stroke="#fff" strokeWidth="1.5" />
        <ellipse cx="0" cy="-25" rx="2.5" ry="1.6" fill={INK} />
        <Eyes y={-30} gap={2.5} w={3.5} />
      </>
    ),
  },
  rat: {
    name: 'Rizzo',
    draw: (
      <>
        <path d="M10 -6 C22 -6 22 -18 16 -22" fill="none" stroke="#c98a8a" strokeWidth="2" strokeLinecap="round" />
        <Body outfit="#4a3a2a" />
        <circle cx="-8" cy="-34" r="4" fill="#7a7480" {...L} />
        <circle cx="8" cy="-34" r="4" fill="#7a7480" {...L} />
        <path d="M-9 -30 Q0 -36 9 -30 L4 -20 L0 -18 L-4 -20Z" fill="#8f8996" {...L} />
        <circle cx="0" cy="-18.5" r="1.6" fill="#e7738a" />
        <path d="M-10 -31 Q0 -35 10 -31 L10 -29 Q0 -33 -10 -29Z" fill="#2b5a9a" stroke={INK} strokeWidth="1" />
        <Eyes y={-26} gap={1.8} w={3.5} />
        <path d="M0.5 -28.5 L6.5 -28.5 L6 -23.5 L1 -23.5Z" fill="#111" />
        <path d="M-9 -29 L10 -24" stroke="#111" strokeWidth="0.8" />
      </>
    ),
  },
  tiger: {
    name: 'Blaze',
    draw: (
      <>
        <Body outfit="#22303e" />
        <circle cx="-8" cy="-35" r="3.5" fill="#e07a2a" {...L} />
        <circle cx="8" cy="-35" r="3.5" fill="#e07a2a" {...L} />
        <ellipse cx="0" cy="-27" rx="11" ry="10" fill="#e07a2a" {...L} />
        <path d="M-4 -24 Q0 -22 4 -24 L3 -19 L-3 -19Z" fill="#f6ead8" />
        <path d="M0 -37 L0 -33 M-4 -36 L-3 -33 M4 -36 L3 -33 M-11 -27 L-7 -27 M11 -27 L7 -27 M-11 -24 L-8 -23 M11 -24 L8 -23" stroke={INK} strokeWidth="1.6" />
        <path d="M-2 -23 L2 -23 L0 -21Z" fill={INK} />
        <Eyes y={-28} gap={2.2} iris="#3fae4a" />
        <path d="M-8 -33 L-4 -24" stroke="#f2b0a0" strokeWidth="1.2" />
      </>
    ),
  },
  raptor: {
    name: 'Rex',
    draw: (
      <>
        <Body outfit="#5a3a1e" />
        <path d="M-6 -36 L-4 -40 L-2 -36 L0 -41 L2 -36 L4 -40 L6 -36" fill="#a33a2a" stroke={INK} strokeWidth="1.2" />
        <path d="M-9 -32 Q-10 -37 0 -37 Q10 -37 9 -32 L14 -26 Q13 -20 2 -20 L-9 -21Z" fill="#5a8a3a" {...L} />
        <path d="M-2 -23 L13 -24" stroke={INK} strokeWidth="1.3" />
        <path d="M2 -23 l1 2 l1 -2 l1 2 l1 -2 l1 2 l1 -2 l1 2" stroke="#fff" strokeWidth="0.9" fill="none" />
        <Eyes y={-30} gap={1.5} iris="#e3b341" w={4} />
        <circle cx="12" cy="-28" r="0.8" fill={INK} />
      </>
    ),
  },
  robot: {
    name: 'Bolt',
    draw: (
      <>
        <Body outfit="#5d6a7a" trim="#3dffe0" />
        <path d="M0 -38 L0 -43" stroke={INK} strokeWidth="2" />
        <circle cx="0" cy="-44" r="2" fill="#ff4d6d" stroke={INK} strokeWidth="1" />
        <rect x="-11" y="-38" width="22" height="18" rx="4" fill="#8f9bab" {...L} />
        <rect x="-8.5" y="-33" width="17" height="6" rx="3" fill="#0a1a20" stroke={INK} strokeWidth="1" />
        <path d="M-6 -30 L-1 -29 M1 -29 L6 -30" stroke="#3dffe0" strokeWidth="2" strokeLinecap="round" />
        <path d="M-5 -23 L5 -23" stroke={INK} strokeWidth="1.2" strokeDasharray="1.5 1.5" />
        <circle cx="-11" cy="-29" r="2" fill="#5d6a7a" stroke={INK} strokeWidth="1" />
        <circle cx="11" cy="-29" r="2" fill="#5d6a7a" stroke={INK} strokeWidth="1" />
      </>
    ),
  },
  ninja: {
    name: 'Kage',
    draw: (
      <>
        <Body outfit="#1c1a26" trim="#c22a3a" />
        <circle cx="0" cy="-28" r="10.5" fill="#1c1a26" {...L} />
        <path d="M-10 -31 L10 -31 L10 -25 L-10 -25Z" fill="#e8c9a8" />
        <path d="M-10.5 -32 L10.5 -32" stroke="#c22a3a" strokeWidth="2.5" />
        <path d="M10 -32 Q16 -34 18 -30 M10 -31 Q15 -30 16 -26" stroke="#c22a3a" strokeWidth="2" fill="none" strokeLinecap="round" />
        <Eyes y={-28} gap={2} w={4} />
      </>
    ),
  },
  knight: {
    name: 'Vale',
    draw: (
      <>
        <Body outfit="#3a4a6a" trim="#d9b25a" />
        <path d="M0 -38 Q4 -46 10 -44 Q6 -42 4 -37" fill="#c22a3a" stroke={INK} strokeWidth="1.3" />
        <path d="M-10 -20 L-11 -30 Q-10 -39 0 -39 Q10 -39 11 -30 L10 -20Z" fill="#a9b0bd" {...L} />
        <path d="M-8 -29 L8 -29" stroke="#111" strokeWidth="2.5" />
        <path d="M0 -38 L0 -21" stroke="#7a8190" strokeWidth="1.5" />
        <path d="M-6 -24 L-6 -21 M-3 -24 L-3 -21 M3 -24 L3 -21 M6 -24 L6 -21" stroke="#5a606c" strokeWidth="1.2" />
        <circle cx="-4" cy="-29" r="0.9" fill="#ffcf3a" />
        <circle cx="4" cy="-29" r="0.9" fill="#ffcf3a" />
      </>
    ),
  },
};

export const AVATARS: { id: AvatarId; name: string; Draw: () => React.ReactElement }[] = (Object.keys(A) as AvatarId[]).map((id) => ({
  id,
  name: A[id].name,
  Draw: () => A[id].draw,
}));

export function AvatarIcon({ id, size = 44 }: { id: AvatarId; size?: number }) {
  return (
    <svg viewBox="-20 -48 40 50" width={size} height={size * 1.25}>
      {A[id].draw}
    </svg>
  );
}
