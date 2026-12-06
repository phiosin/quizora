import type { Lang } from '../lib/i18n';

/** Small drawn flags (flag emojis don't show on Windows). */
export default function Flag({ lang, size = 28 }: { lang: Lang; size?: number }) {
  const h = Math.round((size * 2) / 3);
  const common = { width: size, height: h, viewBox: '0 0 60 40', className: 'flag', 'aria-hidden': true } as const;
  if (lang === 'de')
    return (
      <svg {...common}>
        <rect width="60" height="13.4" fill="#000" />
        <rect y="13.3" width="60" height="13.4" fill="#dd0000" />
        <rect y="26.6" width="60" height="13.4" fill="#ffce00" />
      </svg>
    );
  if (lang === 'es')
    return (
      <svg {...common}>
        <rect width="60" height="40" fill="#aa151b" />
        <rect y="10" width="60" height="20" fill="#f1bf00" />
      </svg>
    );
  return (
    <svg {...common}>
      <clipPath id="uk-c">
        <rect width="60" height="40" />
      </clipPath>
      <g clipPath="url(#uk-c)">
        <rect width="60" height="40" fill="#012169" />
        <path d="M0,0 L60,40 M60,0 L0,40" stroke="#fff" strokeWidth="8" />
        <path d="M0,0 L60,40 M60,0 L0,40" stroke="#c8102e" strokeWidth="3" />
        <path d="M30,0 V40 M0,20 H60" stroke="#fff" strokeWidth="12" />
        <path d="M30,0 V40 M0,20 H60" stroke="#c8102e" strokeWidth="7" />
      </g>
    </svg>
  );
}
