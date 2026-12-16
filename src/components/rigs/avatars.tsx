/** Player avatars: small climbers drawn with feet at (0, 0), about 36 units tall. */
export type AvatarId = 'mouse' | 'hedgehog' | 'frog' | 'raccoon';

const INK = '#120d1f';
const L = { stroke: INK, strokeWidth: 2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

function Mouse() {
  return (
    <>
      <path d="M8 -6 C20 -4 22 -16 16 -20" fill="none" stroke="#e7a3b0" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="0" cy="-12" rx="10" ry="12" fill="#a9a3b8" {...L} />
      <circle cx="-9" cy="-29" r="6.5" fill="#a9a3b8" {...L} />
      <circle cx="9" cy="-29" r="6.5" fill="#a9a3b8" {...L} />
      <circle cx="-9" cy="-29" r="3.5" fill="#f2b8c6" />
      <circle cx="9" cy="-29" r="3.5" fill="#f2b8c6" />
      <ellipse cx="0" cy="-22" rx="9" ry="8" fill="#b8b2c6" {...L} />
      <circle cx="-3.5" cy="-23" r="1.6" fill={INK} />
      <circle cx="3.5" cy="-23" r="1.6" fill={INK} />
      <circle cx="0" cy="-18.5" r="1.8" fill="#e7738a" />
      <path d="M-10 -12 Q0 -8 10 -12 L9 -8 Q0 -4 -9 -8Z" fill="#d6423a" stroke={INK} strokeWidth="1.5" />
      <path d="M-5 0 l0 -2 M5 0 l0 -2" {...L} />
    </>
  );
}
function Hedgehog() {
  return (
    <>
      <path d="M-13 -4 L-16 -12 L-12 -14 L-15 -22 L-9 -22 L-9 -30 L-3 -27 L0 -34 L4 -27 L10 -30 L10 -22 L16 -21 L13 -14 L17 -10 L13 -4Z" fill="#6b4a32" {...L} />
      <ellipse cx="0" cy="-12" rx="9" ry="10" fill="#e8d2b0" {...L} />
      <circle cx="-3.5" cy="-15" r="1.6" fill={INK} />
      <circle cx="3.5" cy="-15" r="1.6" fill={INK} />
      <circle cx="0" cy="-10" r="2" fill={INK} />
      <path d="M-4 0 l0 -2 M4 0 l0 -2" {...L} />
    </>
  );
}
function Frog() {
  return (
    <>
      <ellipse cx="0" cy="-11" rx="13" ry="11" fill="#4fbf6a" {...L} />
      <circle cx="-7" cy="-21" r="6" fill="#4fbf6a" {...L} />
      <circle cx="7" cy="-21" r="6" fill="#4fbf6a" {...L} />
      <circle cx="-7" cy="-21" r="3" fill="#fff" />
      <circle cx="7" cy="-21" r="3" fill="#fff" />
      <circle cx="-7" cy="-21" r="1.6" fill={INK} />
      <circle cx="7" cy="-21" r="1.6" fill={INK} />
      <path d="M-6 -11 Q0 -6 6 -11" fill="none" {...L} />
      <ellipse cx="0" cy="-5" rx="7" ry="4" fill="#bfe8a6" />
      <path d="M-11 0 l-3 0 M11 0 l3 0" {...L} />
    </>
  );
}
function Raccoon() {
  return (
    <>
      <path d="M9 -6 C22 -6 24 -18 18 -22" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M9 -6 C22 -6 24 -18 18 -22" fill="none" stroke="#8a8796" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="3 3" />
      <ellipse cx="0" cy="-11" rx="10" ry="11" fill="#8a8796" {...L} />
      <path d="M-9 -30 L-11 -38 L-4 -32Z M9 -30 L11 -38 L4 -32Z" fill="#6c6978" {...L} />
      <ellipse cx="0" cy="-23" rx="11" ry="9" fill="#a3a0ae" {...L} />
      <path d="M-10 -25 Q0 -20 10 -25 L9 -20 Q0 -17 -9 -20Z" fill="#2a2733" />
      <circle cx="-4" cy="-22.5" r="1.6" fill="#fff" />
      <circle cx="4" cy="-22.5" r="1.6" fill="#fff" />
      <circle cx="0" cy="-17" r="1.8" fill={INK} />
      <path d="M-4 0 l0 -2 M4 0 l0 -2" {...L} />
    </>
  );
}

export const AVATARS: { id: AvatarId; name: string; Draw: () => React.ReactElement }[] = [
  { id: 'mouse', name: 'Pip', Draw: Mouse },
  { id: 'hedgehog', name: 'Bristle', Draw: Hedgehog },
  { id: 'frog', name: 'Hops', Draw: Frog },
  { id: 'raccoon', name: 'Bandit', Draw: Raccoon },
];

export function AvatarIcon({ id, size = 44 }: { id: AvatarId; size?: number }) {
  const A = AVATARS.find((a) => a.id === id)!.Draw;
  return (
    <svg viewBox="-22 -42 44 46" width={size} height={size}>
      <A />
    </svg>
  );
}
