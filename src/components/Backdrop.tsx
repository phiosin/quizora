import { useEffect, useState } from 'react';
import { currentLevel, loadJourney } from '../lib/journey';
import { useRoute } from '../lib/router';
import type { Level } from '../lib/types';

/**
 * The night-cabinet background: a level-tinted night sky, a tile of gold ink diagrams
 * (science, explorer and mechanics classics) drifting slowly, a few twinkles and
 * motifs floating away. Only transforms and opacity are animated, so it stays cheap on phones.
 */

// Every motif exactly once, centred at 0,0 within about ±50: science, explorer and mechanics classics.
const F = "fill='#e8b75a' stroke='none'";
const MOTIFS = [
  // compass rose
  "<circle r='30'/><circle r='22' stroke-dasharray='2 4'/><path d='M0-40 5-5 0 0-5-5zM0 40 5 5 0 0-5 5zM-40 0-5 5 0 0-5-5zM40 0 5 5 0 0 5-5z'/>",
  // DNA
  "<g transform='translate(-12 -55)'><path d='M0 0C24 20 24 40 0 60S-24 100 0 120' transform='scale(.9)'/><path d='M24 0C0 20 0 40 24 60S48 100 24 120' transform='scale(.9)'/><path d='M4 10h16M4 50h16M4 70h16M4 104h16' stroke-width='.9'/></g>",
  // atom
  `<circle r='4' ${F}/><ellipse rx='38' ry='12'/><ellipse rx='38' ry='12' transform='rotate(60)'/><ellipse rx='38' ry='12' transform='rotate(-60)'/>`,
  // unit circle and sine wave
  "<g transform='translate(-60 -30)'><circle cx='30' cy='30' r='26'/><path d='M4 30h52M30 4v52' stroke-width='.8'/><path d='M30 30 48 12'/><path d='M60 30c10-26 22-26 32 0s22 26 32 0' /></g>",
  // Pythagoras
  "<g transform='translate(-30 10)'><path d='M0 0h60L0-45z'/><path d='M0 0v40h60V0M0-45h-40V0' stroke-width='.9'/><path d='M0-8h8v8' stroke-width='.8'/></g>",
  // gears
  "<circle r='24'/><circle r='7'/><path d='M0-24v-8M0 24v8M-24 0h-8M24 0h8M17-17l6-6M-17 17l-6 6M17 17l6 6M-17-17l-6-6'/>",
  // pendulum
  "<g transform='translate(0 -36)'><path d='M-24 0h48'/><path d='M0 0 22 62'/><circle cx='24' cy='68' r='7'/><path d='M-26 64a68 68 0 0 0 52 0' stroke-dasharray='3 4' stroke-width='.9'/></g>",
  // flask
  "<path d='M-8-36h16M-5-36v22L-24 26q-3 8 6 8h36q9 0 6-8L5-14v-22'/><path d='M-17 12h34' stroke-width='.8'/><circle cx='-4' cy='20' r='3'/><circle cx='7' cy='4' r='2'/>",
  // sailing ship
  "<g transform='translate(-40 -10)'><path d='M0 30h80l-10 16H10z'/><path d='M40 30V-20'/><path d='M40-16 66 22H40M40-10 16 22h24'/><path d='M40-20l12 4-12 4'/></g>",
  // protractor
  "<g transform='translate(0 16)'><path d='M-40 0A40 40 0 0 1 40 0Z'/><path d='M0 0 0-40M0 0 28-28M0 0-28-28' stroke-width='.8'/><path d='M-32-4l4 4M-18-14l2 5M18-14l-2 5M32-4l-4 4' stroke-width='.8'/></g>",
  // globe
  "<circle r='30'/><ellipse rx='13' ry='30'/><path d='M-30 0h60M-26-15h52M-26 15h52' stroke-width='.9'/>",
  // constellation
  `<g transform='translate(-48 -14)' stroke-width='1'><path d='M0 0l26 14 30-6 18 20 24-4'/><circle r='2.5' ${F}/><circle cx='26' cy='14' r='2' ${F}/><circle cx='56' cy='8' r='3' ${F}/><circle cx='74' cy='28' r='2' ${F}/><circle cx='98' cy='24' r='2' ${F}/></g>`,
  // telescope on a tripod
  "<path d='M-34-6 22-26l4 10-56 20z'/><path d='M22-26l8-3 4 10-8 3' /><path d='M-4 0-18 36M-4 0 10 36M-4 0v36'/>",
  // magnifying glass
  "<circle cx='-8' cy='-8' r='22'/><path d='M8 8l24 24' stroke-width='4'/><path d='M-20-16a14 14 0 0 1 10-6' stroke-width='.9'/>",
  // light bulb
  "<path d='M-10 18v-6c-10-6-16-14-16-24a26 26 0 0 1 52 0c0 10-6 18-16 24v6z'/><path d='M-10 24h20M-8 30h16M-6-6l6 8 6-8' stroke-width='.9'/>",
  // horseshoe magnet
  "<path d='M-22 26v-26a22 22 0 0 1 44 0v26h-12v-26a10 10 0 0 0-20 0v26z'/><path d='M-22 16h12M10 16h12' stroke-width='.9'/><path d='M-36-30l6 6M36-30l-6 6M0-42v8' stroke-width='.8'/>",
  // hourglass
  "<path d='M-20-34h40M-20 34h40M-16-34c0 20 14 24 14 34S-16 14-16 34M16-34c0 20-14 24-14 34S16 14 16 34'/><path d='M-8 28h16L0 18z' stroke-width='.8'/>",
  // anchor
  "<circle cy='-30' r='7'/><path d='M0-23v57M-14-12h28M-30 14c2 14 16 20 30 20s28-6 30-20M-30 14l-6 6M30 14l6 6'/>",
  // key
  "<circle cx='-26' r='14'/><circle cx='-26' r='5'/><path d='M-12 0h44M22 0v10M30 0v8'/>",
  // treasure map
  "<path d='M-40-26 L-14-32 14-24 40-30 40 26 14 32-14 24-40 30z'/><path d='M-14-32v56M14-24v56' stroke-width='.8'/><path d='M-30 14c8-10 16 0 24-10s14-6 18-2' stroke-dasharray='2 4'/><path d='M18-6l8 8M26-6l-8 8' stroke-width='1.8'/>",
  // mountains with a flag
  "<path d='M-44 30-14-20 2 4 16-14 44 30z'/><path d='M-14-20v-16l12 5-12 5' stroke-width='.9'/>",
  // prism splitting light
  "<path d='M0-30 26 16h-52z'/><path d='M-46-4-12-4' /><path d='M12-6 44-20M13-2 46-8M14 2 46 4' stroke-width='.9'/>",
  // pulley
  "<path d='M-30-40h60M0-40v14'/><circle cy='-12' r='14'/><path d='M-14-12v44M14-12v20'/><rect x='6' y='8' width='16' height='14' rx='2'/>",
  // lever on a fulcrum
  "<path d='M-46 4 46-14'/><path d='M0-5-10 14h20z'/><rect x='-44' y='-14' width='14' height='14'/><path d='M38-26v-12' stroke-width='.8'/><path d='M34-30l4-8 4 8' stroke-width='.8'/>",
  // spring
  "<path d='M-6-40h12M0-40v6c14 2 14 8 0 10s-14 8 0 10 14 8 0 10-14 8 0 10 14 8 0 10v6'/><rect x='-10' y='26' width='20' height='12'/>",
  // rocket
  "<path d='M0-40c12 12 14 30 10 52h-20c-4-22-2-40 10-52z'/><circle cy='-14' r='5'/><path d='M-10 2-20 20h10M10 2l10 18H10M-6 12l6 14 6-14' stroke-width='.9'/>",
  // ringed planet
  "<circle r='20'/><ellipse rx='42' ry='10' transform='rotate(-18)'/><path d='M-14-6a16 16 0 0 1 10-10' stroke-width='.8'/>",
  // thermometer
  "<path d='M-6 18v-48a6 6 0 0 1 12 0v48'/><circle cy='26' r='11'/><path d='M0 18v-26' stroke-width='3'/><path d='M8-24h6M8-12h6M8 0h6' stroke-width='.8'/>",
  // hot-air balloon
  "<path d='M0-42c-24 0-32 22-20 40l12 14h16l12-14c12-18 4-40-20-40z'/><path d='M0-42c-8 10-10 30-8 54M0-42c8 10 10 30 8 54' stroke-width='.8'/><rect x='-8' y='20' width='16' height='12'/>",
  // open book
  "<path d='M0-20c-14-8-30-8-42-2v44c12-6 28-6 42 2 14-8 30-8 42-2v-44c-12-6-28-6-42 2zM0-20v44'/><path d='M-34-6h24M-34 4h24M10-6h24M10 4h24' stroke-width='.8'/>",
  // hexagonal molecule
  "<path d='M0-22 19-11v22L0 22-19 11v-22z'/><path d='M0-22v-16M19 11l14 8M-19 11l-14 8' stroke-width='.9'/><circle cy='-40' r='3'/><circle cx='35' cy='20' r='3'/><circle cx='-35' cy='20' r='3'/>",
  // star
  "<path d='M0-14 4-4h11L6 2l4 11-10-6-10 6 4-11-9-6h11z'/>",
];
// An even grid with a little jitter, so nothing ever shows twice on screen.
const COLS = 8; // 32 motifs: 8 × 4, an even number of rows so the staggered grid tiles seamlessly
const CELL = 250;
const ROWS = Math.ceil(MOTIFS.length / COLS);
const W = COLS * CELL;
const H = ROWS * CELL;
const TILE = `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' fill='none' stroke='#e8b75a' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'>${MOTIFS.map((m, i) => {
  const c = i % COLS;
  const r = Math.floor(i / COLS);
  const jx = ((i * 37) % 41) - 20;
  const jy = ((i * 53) % 41) - 20;
  const rot = ((i * 29) % 31) - 15;
  // stagger every other row by half a cell, like a honeycomb: even spacing in all directions
  const x = c * CELL + CELL / 2 + (r % 2 ? CELL / 2 : 0) + jx;
  return `<g transform='translate(${x % W} ${r * CELL + CELL / 2 + jy}) rotate(${rot}) scale(1.05)'>${m}</g>`;
}).join('')}</svg>`;
const TILE_URL = `url("data:image/svg+xml,${encodeURIComponent(TILE)}")`;
const TILE_VARS = { '--tile-w': `${W}px`, '--tile-h': `${H}px` } as React.CSSProperties;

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
      <div className="backdrop-ink" style={{ backgroundImage: TILE_URL, ...TILE_VARS }} />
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
