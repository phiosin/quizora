/**
 * Quizora's animation engine: hand-drawn SVG "rigs" animated with the browser's own Web Animations API.
 * No library, no files to download: a character is an SVG whose parts carry data-part="…" names,
 * and a rig is a set of named clips (keyframes per part). Clips play once or loop; idle clips loop
 * and get small random life (blinks, glances) on top.
 *
 * Rules (see docs/concept.md):
 * - Animate transform and opacity only (smooth on cheap phones).
 * - Every part has its pivot set with transform-origin in the SVG (data-part elements use transform-box: fill-box).
 * - Easing: anticipation and overshoot for character moves ("squash and stretch"), ease-out for UI.
 * - Respect prefers-reduced-motion: loops stop, one-shot clips jump to their end.
 */

export type Frames = Keyframe[];
export interface Track {
  part: string;
  frames: Frames;
  /** Defaults from the clip. */
  duration?: number;
  delay?: number;
  easing?: string;
  iterations?: number;
}
export interface Clip {
  tracks: Track[];
  duration: number;
  /** Loop forever (idle). */
  loop?: boolean;
  easing?: string;
  /** Clip to fall back to when a one-shot ends. */
  then?: string;
}
export type Rig = Record<string, Clip>;

export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Easings we use everywhere. */
export const EASE = {
  out: 'cubic-bezier(0.22, 1, 0.36, 1)',
  inOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
  /** Overshoots a little: lively character moves. */
  back: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  /** A bounce-in for stamps and pop-ups. */
  pop: 'cubic-bezier(0.2, 1.6, 0.4, 1)',
};

/** Plays rig clips on one SVG. */
export class Player {
  private running: Animation[] = [];
  private life = 0;
  private current = '';
  constructor(
    private root: SVGElement,
    private rig: Rig,
  ) {}

  part(name: string) {
    return this.root.querySelectorAll<SVGElement>(`[data-part="${name}"]`);
  }

  play(name: string): Promise<void> {
    const clip = this.rig[name];
    if (!clip) return Promise.resolve();
    this.stop();
    this.current = name;
    const reduce = reducedMotion();
    const done: Promise<unknown>[] = [];
    for (const tr of clip.tracks) {
      for (const el of this.part(tr.part)) {
        const a = el.animate(tr.frames, {
          duration: reduce ? 1 : tr.duration ?? clip.duration,
          delay: reduce ? 0 : tr.delay ?? 0,
          easing: tr.easing ?? clip.easing ?? EASE.inOut,
          iterations: clip.loop && !reduce ? tr.iterations ?? Infinity : 1,
          fill: clip.loop ? 'none' : 'forwards',
        });
        this.running.push(a);
        if (!clip.loop) done.push(a.finished.catch(() => undefined));
      }
    }
    if (clip.loop) {
      this.startLife();
      return Promise.resolve();
    }
    return Promise.all(done).then(() => {
      if (this.current === name && clip.then) void this.play(clip.then);
    });
  }

  /** Blinks and glances while idling, at random moments. */
  private startLife() {
    window.clearTimeout(this.life);
    if (reducedMotion()) return;
    const tick = () => {
      const r = Math.random();
      if (r < 0.7) this.blink();
      else this.glance();
      this.life = window.setTimeout(tick, 1800 + Math.random() * 3200);
    };
    this.life = window.setTimeout(tick, 800 + Math.random() * 1500);
  }

  blink() {
    for (const el of this.part('lids')) el.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: 160, easing: 'ease-in-out' });
  }

  glance() {
    const dx = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 3);
    for (const el of this.part('pupils'))
      el.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${dx}px,0)`, offset: 0.2 }, { transform: `translate(${dx}px,0)`, offset: 0.8 }, { transform: 'translate(0,0)' }], {
        duration: 1400,
        easing: EASE.inOut,
      });
  }

  stop() {
    window.clearTimeout(this.life);
    for (const a of this.running) a.cancel();
    this.running = [];
  }
}

/** Moves an element along an SVG path (e.g. the climber up the mountain). Resolves when it arrives. */
export function alongPath(el: SVGGraphicsElement, path: SVGPathElement, from: number, to: number, ms = 1200): Promise<void> {
  const len = path.getTotalLength();
  const reduce = reducedMotion();
  return new Promise((resolve) => {
    const start = performance.now();
    const step = (now: number) => {
      const p = reduce ? 1 : Math.min(1, (now - start) / ms);
      // ease in-out
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const pt = path.getPointAtLength(len * (from + (to - from) * e));
      el.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
      if (p < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

/** Draws a path on like ink from a pen (stroke-dashoffset). */
export function inkIn(path: SVGPathElement, ms = 900, delay = 0) {
  const len = path.getTotalLength();
  path.style.strokeDasharray = `${len}`;
  return path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: reducedMotion() ? 1 : ms, delay, easing: EASE.out, fill: 'both' });
}
