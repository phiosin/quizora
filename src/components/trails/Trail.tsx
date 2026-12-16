import { useEffect, useRef } from 'react';
import { alongPath, EASE } from '../../lib/anim';
import { sfx } from '../../lib/sound';
import { AVATARS, type AvatarId } from '../rigs/avatars';

/** One stop on a lair's trail. `s` = how big the climber looks there (smaller = further back). */
export interface Stop {
  x: number;
  y: number;
  s: number;
  name: string;
  line: string;
  lx: number;
  ly: number;
  /** The route into this stop from the one before, if it isn't a plain jump (a geyser, trampoline bounces…). */
  path?: string;
}

type Q = (sel: string) => SVGElement | null | undefined;
/** What every lair's trail takes. */
export interface TrailProps {
  reached: number;
  avatar: AvatarId;
  /** The boss is at its window (eyes lit brighter). */
  bossHere?: boolean;
  onArrive?: (stop: number) => void;
  /** Start without the walk-in (seen before). */
  skipIntro?: boolean;
}
/** What a lair's special move gets to work with. */
export interface MoveKit {
  q: Q;
  /** The segment's route path. */
  route: SVGPathElement;
  /** Move along a path (d string or element), from → to (0..1), in ms. */
  along: (p: string | SVGPathElement, ms: number, from?: number, to?: number) => Promise<void>;
  crouch: () => void;
  land: () => void;
  /** Rotate the climber (e.g. riding a clock hand). */
  squash: SVGGElement | null;
}

const INK = '#120d1f';
export const fb = (origin: string): React.CSSProperties => ({ transformBox: 'fill-box', transformOrigin: origin });

const arc = (a: Stop, b: Stop) => {
  if (b.path) return b.path;
  const cx = (a.x + b.x) / 2;
  const cy = Math.min(a.y, b.y) - 46;
  return `M${a.x} ${a.y} Q${cx} ${cy} ${b.x} ${b.y}`;
};

/**
 * The climb, shared by every lair: the scene is drawn by the lair, the trail draws the route (dotted jumps, gold
 * once walked), the stops with their names, and the climber jumping from stop to stop (crouch, arc, land; smaller
 * the further back it goes). `onEvent(i, q)` lets the lair make something happen at stop i.
 */
export default function Trail({
  stops,
  reached,
  avatar,
  label,
  viewBox = '0 0 360 592',
  scene,
  onEvent,
  intro,
  moves,
  onArrive,
}: {
  stops: Stop[];
  reached: number;
  avatar: AvatarId;
  label: string;
  viewBox?: string;
  scene: React.ReactNode;
  onEvent?: (i: number, q: (sel: string) => SVGElement | null | undefined) => void;
  /** Played once when the climb starts at stop 0: walk in along `walk` (ends at a waiting spot), let the lair do
   *  its thing (`act`: the gate creaks open, the clock strikes), then hop along `hop` onto stop 0. */
  intro?: { walk: string; hop: string; act?: (q: Q) => Promise<void>; land?: (q: Q) => void };
  /** Special moves, by the stop they lead to (only going up; falling back is always a plain fall). */
  moves?: Record<number, (k: MoveKit) => Promise<void>>;
  onArrive?: (stop: number) => void;
}) {
  const walkP = useRef<SVGPathElement>(null);
  const hopP = useRef<SVGPathElement>(null);
  const segs = useRef<(SVGPathElement | null)[]>([]);
  const who = useRef<SVGGElement>(null);
  const depth = useRef<SVGGElement>(null);
  const squash = useRef<SVGGElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const at = useRef(reached);
  const crouch = () => squash.current?.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.25,0.75)' }, { transform: 'scale(0.85,1.2)' }], { duration: 180, easing: EASE.out });
  const land = () => squash.current?.animate([{ transform: 'scale(1.3,0.7)' }, { transform: 'scale(0.95,1.08)' }, { transform: 'scale(1,1)' }], { duration: 260, easing: EASE.back });
  const pathOf = (d: string) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    el.setAttribute('d', d);
    el.setAttribute('fill', 'none');
    svg.current?.appendChild(el);
    return el;
  };
  const busy = useRef(Promise.resolve());

  useEffect(() => {
    const s = stops[reached];
    who.current?.setAttribute('transform', `translate(${s.x} ${s.y})`);
    depth.current?.setAttribute('transform', `scale(${s.s})`);
    if (intro && reached === 0 && walkP.current && hopP.current) {
      const q = (sel: string) => svg.current?.querySelector<SVGElement>(sel);
      const p0 = walkP.current.getPointAtLength(0);
      who.current?.setAttribute('transform', `translate(${p0.x} ${p0.y})`);
      busy.current = (async () => {
        await new Promise((r) => setTimeout(r, 350));
        // walk in, bobbing
        const bob = squash.current?.animate([{ transform: 'translateY(0) rotate(-3deg)' }, { transform: 'translateY(-4px) rotate(0)' }, { transform: 'translateY(0) rotate(3deg)' }], { duration: 300, iterations: Infinity, direction: 'alternate' });
        // footsteps while walking; stop by themselves if the trail is gone (switched lair, left the page)
        const steps = window.setInterval(() => (svg.current?.isConnected ? sfx.step() : window.clearInterval(steps)), 600);
        window.setTimeout(() => window.clearInterval(steps), 2000);
        await alongPath(who.current!, walkP.current!, 0, 1, 1700);
        window.clearInterval(steps);
        bob?.cancel();
        await intro.act?.(q);
        crouch();
        sfx.step();
        await alongPath(who.current!, hopP.current!, 0, 1, 550);
        land();
        intro.land?.(q);
        onArrive?.(0);
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const target = reached;
    const up0 = target > at.current;
    busy.current = busy.current.then(async () => {
      while (at.current !== target && who.current) {
        const up = target > at.current;
        const seg = up ? at.current : at.current - 1;
        const path = segs.current[seg];
        if (!path) break;
        const falling = !up;
        const next = stops[at.current + (up ? 1 : -1)];
        const ms = falling ? 650 : 800;
        const special = up ? moves?.[at.current + 1] : undefined;
        if (special) {
          const el = who.current;
          const s0 = stops[at.current].s;
          await special({
            q: (sel) => svg.current?.querySelector<SVGElement>(sel),
            route: path,
            squash: squash.current,
            crouch,
            land,
            along: async (p, t, from = 0, to = 1) => {
              const pe = typeof p === 'string' ? pathOf(p) : p;
              depth.current?.animate([{ transform: `scale(${s0})` }, { transform: `scale(${next.s})` }], { duration: t, easing: EASE.inOut, fill: 'forwards' });
              await alongPath(el, pe, from, to, t);
              if (typeof p === 'string') pe.remove();
            },
          });
        } else {
          crouch();
          depth.current?.animate([{ transform: `scale(${stops[at.current].s})` }, { transform: `scale(${next.s})` }], { duration: ms, easing: EASE.inOut, fill: 'forwards' });
          if (falling) sfx.wrong();
          else sfx.step();
          await alongPath(who.current, path, up ? 0 : 1, up ? 1 : 0, ms);
          land();
        }
        at.current += up ? 1 : -1;
      }
      if (at.current === target) {
        if (up0) onEvent?.(target, (sel) => svg.current?.querySelector<SVGElement>(sel));
        onArrive?.(target);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reached]);

  const A = AVATARS.find((a) => a.id === avatar)!.Draw;
  return (
    <svg ref={svg} viewBox={viewBox} className="trail-svg" aria-label={label}>
      {scene}
      {intro && (
        <g fill="none" stroke="#e8b64c" strokeWidth="2.5" strokeDasharray="1 7" strokeLinecap="round" className="trail-route">
          <path ref={walkP} d={intro.walk} />
          <path ref={hopP} d={intro.hop} />
        </g>
      )}
      {stops.slice(1).map((b, i) => (
        <path
          key={i}
          ref={(el) => {
            segs.current[i] = el;
          }}
          d={arc(stops[i], b)}
          fill="none"
          stroke={i < reached ? '#e8b64c' : '#ffffff40'}
          strokeWidth="2.5"
          strokeDasharray="1 7"
          strokeLinecap="round"
          className="trail-route"
        />
      ))}
      {stops.map((s, i) => {
        const state = i < reached ? 'done' : i === reached ? 'here' : 'next';
        const last = i === stops.length - 1;
        return (
          <g key={i} className={`trail-stop ${state} ${last ? 'boss' : ''}`}>
            <ellipse cx={s.x} cy={s.y + 1} rx={12 * s.s} ry={4 * s.s} fill={state === 'done' ? '#e8b64c' : last ? '#ffb02055' : '#ffffff30'} stroke={INK} strokeWidth="1.2" />
          </g>
        );
      })}
      <g ref={who}>
        <g ref={depth}>
          <g ref={squash} style={fb('50% 100%')}>
            <A />
          </g>
        </g>
      </g>
    </svg>
  );
}

/** Shared scenery bits. */
export const Cloud = ({ x, y, s = 1, o = 0.85, cls, fill = '#2e2858' }: { x: number; y: number; s?: number; o?: number; cls: string; fill?: string }) => (
  <g className={cls} opacity={o}>
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      <ellipse cx="0" cy="0" rx="26" ry="9" />
      <ellipse cx="-12" cy="-5" rx="12" ry="9" />
      <ellipse cx="8" cy="-8" rx="15" ry="11" />
      <ellipse cx="22" cy="-2" rx="10" ry="7" />
    </g>
  </g>
);

export const Stars = ({ pts }: { pts: number[][] }) => (
  <g fill="#f5e7c4">
    {pts.map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r={i % 3 ? 0.9 : 1.3} className="trail-star" style={{ animationDelay: `${(i * 0.7) % 4}s` }} />
    ))}
  </g>
);
