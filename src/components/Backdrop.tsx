import { useEffect, useState } from 'react';
import { currentLevel, loadJourney } from '../lib/journey';
import { useRoute } from '../lib/router';
import type { Level } from '../lib/types';

/**
 * The night-cabinet background: a level-tinted night sky, a tile of gold ink diagrams
 * (science, explorer and mechanics classics) drifting slowly, a few twinkles and
 * motifs floating away. Only transforms and opacity are animated, so it stays cheap on phones.
 */

// 480×480 tile, seamless when repeated
const TILE = `<svg xmlns='http://www.w3.org/2000/svg' width='480' height='480' fill='none' stroke='#e8b75a' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'>
<g transform='translate(70 70)'><circle r='30'/><circle r='22' stroke-dasharray='2 4'/><path d='M0-40 5-5 0 0-5-5zM0 40 5 5 0 0-5 5zM-40 0-5 5 0 0-5-5zM40 0 5 5 0 0 5-5z'/><path d='M-20-20-4-4M20 20 4 4M20-20 4-4M-20 20-4 4' stroke-width='.8'/></g>
<g transform='translate(190 18)'><path d='M0 0C24 20 24 40 0 60S-24 100 0 120'/><path d='M24 0C0 20 0 40 24 60S48 100 24 120'/><path d='M4 10h16M10 22h4M4 50h16M4 70h16M10 82h4M4 110h16' stroke-width='.9'/></g>
<g transform='translate(360 78)'><circle r='4' fill='#e8b75a' stroke='none'/><ellipse rx='34' ry='11'/><ellipse rx='34' ry='11' transform='rotate(60)'/><ellipse rx='34' ry='11' transform='rotate(-60)'/></g>
<g transform='translate(40 210)'><circle cx='30' cy='30' r='26'/><path d='M4 30h52M30 4v52' stroke-width='.8'/><path d='M30 30 48 12'/><path d='M48 12h22' stroke-dasharray='2 3' stroke-width='.8'/><path d='M70 30c10-26 22-26 32 0s22 26 32 0 22-26 32 0' /><path d='M70 30h100' stroke-width='.8'/></g>
<g><path d='M290 260h60l-60-45z'/><path d='M290 260v60h60v-60M290 215h-45v45h45M350 260l45-60-60-45-45 60' stroke-width='.9'/><path d='M290 252h8v8' stroke-width='.8'/></g>
<g transform='translate(430 330)'><circle r='20'/><circle r='6'/><path d='M0-20v-7M0 20v7M-20 0h-7M20 0h7M14-14l5-5M-14 14l-5 5M14 14l5 5M-14-14l-5-5'/></g>
<g transform='translate(392 382)'><circle r='12'/><circle r='3'/><path d='M0-12v-5M0 12v5M-12 0h-5M12 0h5M8-8l4-4M-8 8l-4 4M8 8l4 4M-8-8l-4-4'/></g>
<g transform='translate(170 300)'><path d='M-24 0h48'/><path d='M0 0 22 62'/><circle cx='24' cy='68' r='7'/><path d='M-26 64a68 68 0 0 0 52 0' stroke-dasharray='3 4' stroke-width='.9'/><path d='M0 0v70' stroke-dasharray='2 4' stroke-width='.8'/></g>
<g transform='translate(260 360)'><path d='M-10-14h20'/><path d='M0-14v8'/><circle cy='8' r='14'/><path d='M-14 8v46M14 8v24'/><rect x='6' y='32' width='16' height='14' rx='2'/></g>
<g transform='translate(40 400)'><path d='M0 30h80l-10 16H10z'/><path d='M40 30V-10'/><path d='M40-6 66 22H40M40-2 16 22h24'/><path d='M40-10l12 4-12 4'/><path d='M-10 54c10-5 20 5 30 0s20 5 30 0 20 5 30 0' stroke-width='.9'/></g>
<g transform='translate(330 430)'><path d='M-30 0A40 40 0 0 1 30 0'/><path d='M-30 0 0-40 30 0'/><path d='M0-40 14 2'/><path d='M-24-4l4 4M-12-10l2 5M12-10l-2 5M24-4l-4 4' stroke-width='.8'/></g>
<g transform='translate(440 190)'><circle r='26'/><ellipse rx='11' ry='26'/><path d='M-26 0h52M-22-13h44M-22 13h44' stroke-width='.9'/></g>
<g stroke-width='1'><path d='M120 150l26 14 30-6 18 20 24-4'/><circle cx='120' cy='150' r='2' fill='#e8b75a'/><circle cx='146' cy='164' r='2' fill='#e8b75a'/><circle cx='176' cy='158' r='2.5' fill='#e8b75a'/><circle cx='194' cy='178' r='2' fill='#e8b75a'/><circle cx='218' cy='174' r='2' fill='#e8b75a'/></g>
<g transform='translate(250 250)' stroke-width='1'><path d='M0-9 2.6-2.8 9-2.8 3.8 1.4 5.8 8 0 4 -5.8 8-3.8 1.4-9-2.8-2.6-2.8z'/></g>
<g transform='translate(120 460)' stroke-width='1'><path d='M0 0l3 3M3 0 0 3'/></g>
</svg>`;
const TILE_URL = `url("data:image/svg+xml,${encodeURIComponent(TILE.replace(/\n/g, ''))}")`;

/** Night-sky tint per level: study (amber), harbour (teal), desert (gold), jungle (green), ice (blue), observatory (violet). */
export const LEVEL_TINT: Record<Level, string> = {
  1: '#3a2614',
  2: '#0f3442',
  3: '#4a3410',
  4: '#123a22',
  5: '#17305a',
  6: '#2e1658',
};

const FLOATERS = ['✦', '·', '✧', '·', '✦', '·'];

export default function Backdrop() {
  const route = useRoute();
  const [level, setLevel] = useState<Level>(() => currentLevel(loadJourney()));
  // Re-read on every screen change (the journey may have moved on)
  useEffect(() => setLevel(currentLevel(loadJourney())), [route.join('/')]);
  return (
    <div className="backdrop" aria-hidden style={{ '--tint': LEVEL_TINT[level] } as React.CSSProperties}>
      <div className="backdrop-sky" />
      <div className="backdrop-ink" style={{ backgroundImage: TILE_URL }} />
      <div className="backdrop-float">
        {FLOATERS.map((f, i) => (
          <span key={i} style={{ left: `${8 + i * 16}%`, animationDelay: `${i * 4.3}s`, animationDuration: `${22 + (i % 3) * 6}s` }}>
            {f}
          </span>
        ))}
      </div>
    </div>
  );
}
