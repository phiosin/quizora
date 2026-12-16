/**
 * Quizora's sound kit: every sound is synthesized in the browser (no audio files, nothing to download,
 * works offline). One small engine (notes with envelopes, filtered noise, a soft reverb, a master limiter)
 * and a catalogue of named sounds. The soundboard (#/lab) plays every sound in SOUNDS.
 *
 * Style rules (see docs/concept.md):
 * - "Night cabinet": warm and wooden (marimba, celesta, soft brass), never 8-bit beeps.
 * - Short: UI sounds under 120 ms, feedback under 400 ms, celebrations under 2 s.
 * - Major and rising = good, low and falling = bad, but never harsh: a wrong answer is a soft "thud".
 * - Quiet by default; celebrations a little louder, UI ticks very quiet.
 */

const KEY = 'quizora:muted';
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let verb: ConvolverNode | null = null;
let muted = (() => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
})();

/** Overall loudness (0–1). */
const VOLUME = 0.22;

function ac(): AudioContext | null {
  if (muted) return null;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      // Master: gain → gentle limiter → speakers
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.18;
      master = ctx.createGain();
      master.gain.value = VOLUME;
      master.connect(comp).connect(ctx.destination);
      // A small room: a generated impulse (no file), mixed in quietly
      verb = ctx.createConvolver();
      verb.buffer = impulse(ctx, 1.1, 2.6);
      const wet = ctx.createGain();
      wet.gain.value = 0.22;
      verb.connect(wet).connect(master);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function impulse(c: AudioContext, seconds: number, decay: number) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

const NOTE = (n: string) => {
  // "C4", "F#5", "Bb3" → Hz
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(n)!;
  const base = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1] as 'C'];
  const semis = base + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12;
  return 440 * Math.pow(2, semis / 12);
};
type Pitch = number | string;
const hz = (p: Pitch) => (typeof p === 'number' ? p : NOTE(p));

interface NoteOpts {
  /** Waveform; 'marimba' and 'bell' are made of two partials. */
  wave?: OscillatorType | 'marimba' | 'bell' | 'brass';
  at?: number;
  dur?: number;
  vol?: number;
  /** Glide to this pitch over the note. */
  to?: Pitch;
  attack?: number;
  /** Low-pass cutoff in Hz (softer sound). */
  lp?: number;
  /** Reverb send 0–1. */
  wet?: number;
}

/** One note through an envelope. */
function note(p: Pitch, v: NoteOpts = {}) {
  const c = ac();
  if (!c || !master) return;
  const { wave = 'sine', at = 0, dur = 0.2, vol = 1, to, attack = 0.008, lp = 6000, wet = 0.3 } = v;
  const t = c.currentTime + at;
  const out = c.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.linearRampToValueAtTime(vol, t + attack);
  out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lp;
  out.connect(filter);
  filter.connect(master);
  if (wet && verb) {
    const send = c.createGain();
    send.gain.value = wet;
    filter.connect(send).connect(verb);
  }
  // Partials: [ratio, level, wave]
  const partials: [number, number, OscillatorType][] =
    wave === 'marimba'
      ? [[1, 1, 'sine'], [4, 0.18, 'sine'], [10, 0.04, 'sine']]
      : wave === 'bell'
        ? [[1, 1, 'sine'], [2.76, 0.35, 'sine'], [5.4, 0.12, 'sine']]
        : wave === 'brass'
          ? [[1, 0.7, 'sawtooth'], [2, 0.25, 'square']]
          : [[1, 1, wave]];
  for (const [ratio, level, w] of partials) {
    const o = c.createOscillator();
    o.type = w;
    o.frequency.setValueAtTime(hz(p) * ratio, t);
    if (to) o.frequency.exponentialRampToValueAtTime(hz(to) * ratio, t + dur);
    const g = c.createGain();
    // Higher partials of a marimba die out faster
    g.gain.setValueAtTime(level, t);
    if (ratio > 1 && wave === 'marimba') g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.35);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
}

/** Filtered noise: swooshes, thuds, drums, paper. */
function noise(v: { at?: number; dur?: number; vol?: number; from?: number; to?: number; type?: BiquadFilterType; q?: number; wet?: number } = {}) {
  const c = ac();
  if (!c || !master) return;
  const { at = 0, dur = 0.2, vol = 0.6, from = 800, to = from, type = 'bandpass', q = 1, wet = 0.15 } = v;
  const t = c.currentTime + at;
  const len = Math.ceil(c.sampleRate * (dur + 0.05));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  if (wet && verb) {
    const s = c.createGain();
    s.gain.value = wet;
    g.connect(s).connect(verb);
  }
  src.start(t);
  src.stop(t + dur + 0.05);
}

const arp = (notes: Pitch[], step: number, v: NoteOpts = {}) => notes.forEach((n, i) => note(n, { ...v, at: (v.at ?? 0) + i * step }));
const chord = (notes: Pitch[], v: NoteOpts = {}) => notes.forEach((n) => note(n, { ...v, vol: (v.vol ?? 1) / Math.sqrt(notes.length) }));
/** A soft drum: a falling sine plus a little noise. */
const drum = (at = 0, pitch = 110, vol = 0.9) => {
  note(pitch, { at, dur: 0.35, to: pitch * 0.5, vol, wet: 0.2 });
  noise({ at, dur: 0.08, from: 1200, vol: vol * 0.25 });
};

export interface SoundInfo {
  id: string;
  group: 'Interface' | 'Answers' | 'Rounds' | 'Journey' | 'Bosses' | 'Duels';
  name: string;
  /** When it plays, and what it should feel like. */
  when: string;
  play: () => void;
}

/** The catalogue. Order = order on the soundboard. */
export const SOUNDS: SoundInfo[] = [
  // ---- Interface ----
  { id: 'click', group: 'Interface', name: 'Tap', when: 'Any button. A soft wooden tick, barely there.', play: () => note('E6', { wave: 'marimba', dur: 0.07, vol: 0.35, wet: 0 }) },
  { id: 'swoosh', group: 'Interface', name: 'Page turn', when: 'Moving to another screen. Paper sliding.', play: () => noise({ dur: 0.22, from: 2500, to: 600, vol: 0.35, q: 0.7 }) },
  { id: 'toggle', group: 'Interface', name: 'Toggle', when: 'Switching an option, picking a tile.', play: () => arp(['A5', 'E6'], 0.05, { wave: 'marimba', dur: 0.1, vol: 0.4, wet: 0.1 }) },
  { id: 'veto', group: 'Interface', name: 'Veto stamp', when: 'A theme gets vetoed. A rubber stamp.', play: () => { noise({ dur: 0.12, from: 400, to: 150, type: 'lowpass', vol: 0.9 }); note('A2', { dur: 0.15, vol: 0.5, wet: 0.05 }); } },

  // ---- Answers ----
  { id: 'correct', group: 'Answers', name: 'Right', when: 'A right answer. Two rising marimba notes: quick and happy.', play: () => arp(['E5', 'B5'], 0.07, { wave: 'marimba', dur: 0.32, vol: 0.9 }) },
  { id: 'wrong', group: 'Answers', name: 'Wrong', when: 'A wrong answer. A soft low thud, never a buzzer.', play: () => { note('D3', { wave: 'triangle', dur: 0.28, to: 'A2', vol: 0.8, lp: 900, wet: 0.1 }); noise({ dur: 0.1, from: 300, type: 'lowpass', vol: 0.4 }); } },
  { id: 'streak', group: 'Answers', name: 'Streak', when: 'Several right in a row: the pitch climbs with each one (here: 5 in a row).', play: () => sfx.streak(5) },
  { id: 'tick', group: 'Answers', name: 'Clock tick', when: 'Last 5 seconds of a question. A quiet clock.', play: () => noise({ dur: 0.03, from: 3500, vol: 0.5, q: 4, wet: 0 }) },
  { id: 'timeup', group: 'Answers', name: 'Time up', when: 'The clock ran out. A falling sigh.', play: () => note('A4', { wave: 'triangle', dur: 0.45, to: 'D4', vol: 0.6, lp: 1600 }) },
  { id: 'drop', group: 'Answers', name: 'Card drop', when: 'A timeline card lands, a pin goes on the map.', play: () => { noise({ dur: 0.06, from: 900, type: 'lowpass', vol: 0.7, wet: 0 }); note('G4', { wave: 'marimba', dur: 0.12, vol: 0.4 }); } },

  // ---- Rounds ----
  { id: 'countdown', group: 'Rounds', name: '3, 2, 1, go', when: 'Before a round or a duel starts.', play: () => sfx.countdown() },
  { id: 'start', group: 'Rounds', name: 'Round start', when: 'Pressing Start. A short rising run.', play: () => arp(['C5', 'E5', 'G5', 'C6'], 0.06, { wave: 'marimba', dur: 0.25, vol: 0.7 }) },
  { id: 'theme', group: 'Rounds', name: 'New theme', when: 'The theme card in a quiz mix flips. A celesta shimmer.', play: () => arp(['G5', 'D6', 'G6'], 0.05, { wave: 'bell', dur: 0.5, vol: 0.35, wet: 0.5 }) },
  { id: 'star', group: 'Rounds', name: 'Star', when: 'A star stamps onto the result. A sparkle.', play: () => { note('E6', { wave: 'bell', dur: 0.6, vol: 0.5, wet: 0.6 }); note('B6', { wave: 'bell', at: 0.05, dur: 0.5, vol: 0.3, wet: 0.6 }); } },
  { id: 'finish', group: 'Rounds', name: 'Round done', when: 'The end of a round. A small cadence.', play: () => arp(['G5', 'E5', 'G5', 'C6'], 0.1, { wave: 'marimba', dur: 0.35, vol: 0.7 }) },
  { id: 'perfect', group: 'Rounds', name: 'Perfect!', when: 'A perfect round or route. Brass fanfare with a sparkle: excellence.', play: () => sfx.perfect() },
  { id: 'newbest', group: 'Rounds', name: 'New best', when: 'A new personal best. A rising bell run.', play: () => arp(['C6', 'E6', 'G6', 'C7', 'E7'], 0.06, { wave: 'bell', dur: 0.7, vol: 0.35, wet: 0.6 }) },

  // ---- Journey ----
  { id: 'step', group: 'Journey', name: 'Climb a step', when: 'Your marker moves up the mountain.', play: () => { noise({ dur: 0.08, from: 600, type: 'lowpass', vol: 0.5, wet: 0 }); note('C5', { wave: 'marimba', at: 0.06, dur: 0.2, vol: 0.5 }); } },
  { id: 'unlock', group: 'Journey', name: 'Unlocked', when: 'A new game opens. A key turns, a chest opens.', play: () => { noise({ dur: 0.05, from: 2000, vol: 0.5, q: 3, wet: 0 }); noise({ at: 0.08, dur: 0.05, from: 1500, vol: 0.5, q: 3, wet: 0 }); arp(['D5', 'F#5', 'A5', 'D6'], 0.07, { at: 0.16, wave: 'bell', dur: 0.6, vol: 0.4, wet: 0.5 }); } },
  { id: 'heart', group: 'Journey', name: 'Heart lost', when: 'Losing a boss fight costs a heart. Hollow and a little sad.', play: () => { note('E4', { wave: 'triangle', dur: 0.3, vol: 0.6 }); note('C4', { wave: 'triangle', at: 0.18, dur: 0.6, to: 'B3', vol: 0.6, lp: 1400 }); } },
  { id: 'runover', group: 'Journey', name: 'Run over', when: 'The last heart is gone. A slow minor fall.', play: () => arp(['A4', 'F4', 'D4', 'A3'], 0.22, { wave: 'triangle', dur: 0.7, vol: 0.55, lp: 1500, wet: 0.5 }) },

  // ---- Bosses ----
  { id: 'bossappear', group: 'Bosses', name: 'A boss appears', when: 'Enough stars: the boss shows up. Drums and a low horn.', play: () => sfx.bossAppear() },
  { id: 'bosslaugh', group: 'Bosses', name: 'Boss gloats', when: 'The boss wins a round. A playful low "ho ho".', play: () => { note('G3', { wave: 'brass', dur: 0.18, vol: 0.35, lp: 1200 }); note('D3', { wave: 'brass', at: 0.2, dur: 0.3, vol: 0.35, lp: 1000 }); } },
  { id: 'bosshit', group: 'Bosses', name: 'Boss stunned', when: 'You win a round against the boss. A punchy hit.', play: () => { drum(0, 160, 1); noise({ at: 0.02, dur: 0.18, from: 3000, to: 800, vol: 0.4 }); } },
  { id: 'victory', group: 'Bosses', name: 'Boss defeated', when: 'You beat the boss. The big one: drums, brass, bells.', play: () => sfx.victory() },

  // ---- Duels ----
  { id: 'join', group: 'Duels', name: 'Someone joined', when: 'Your opponent joins the duel. A doorbell.', play: () => { note('E5', { wave: 'bell', dur: 0.5, vol: 0.45 }); note('C5', { wave: 'bell', at: 0.22, dur: 0.7, vol: 0.45 }); } },
  { id: 'yourturn', group: 'Duels', name: 'Your turn', when: 'It is your turn to pick or play.', play: () => arp(['E5', 'A5', 'E6'], 0.08, { wave: 'marimba', dur: 0.3, vol: 0.6 }) },
  { id: 'theirturn', group: 'Duels', name: 'Their turn', when: 'Waiting for the other player.', play: () => note('C5', { wave: 'marimba', dur: 0.3, vol: 0.4 }) },
  { id: 'win', group: 'Duels', name: 'You won the duel', when: 'Final result: you won.', play: () => arp(['C5', 'G5', 'C6', 'E6', 'G6'], 0.09, { wave: 'marimba', dur: 0.5, vol: 0.6 }) },
  { id: 'lose', group: 'Duels', name: 'You lost the duel', when: 'Final result: you lost. Friendly, not punishing.', play: () => arp(['G5', 'E5', 'C5'], 0.14, { wave: 'marimba', dur: 0.5, vol: 0.5, lp: 2500 }) },
];

const byId = (id: string) => SOUNDS.find((s) => s.id === id)!.play();

export const sfx = {
  click: () => byId('click'),
  correct: () => byId('correct'),
  wrong: () => byId('wrong'),
  start: () => byId('start'),
  join: () => byId('join'),
  /** Your veto turn starts */
  yourTurn: () => byId('yourturn'),
  /** Opponent's veto turn starts */
  theirTurn: () => byId('theirturn'),
  tick: () => byId('tick'),
  /** The other player in a live duel has answered: two soft rising notes. */
  theyAnswered: () => { note('E5', { wave: 'triangle', dur: 0.09, vol: 0.3, lp: 3000, wet: 0.15 }); note('A5', { at: 0.08, wave: 'triangle', dur: 0.14, vol: 0.3, lp: 3000, wet: 0.2 }); },
  veto: () => byId('veto'),
  finish: () => byId('finish'),
  star: () => byId('star'),
  swoosh: () => byId('swoosh'),
  toggle: () => byId('toggle'),
  drop: () => byId('drop'),
  timeUp: () => byId('timeup'),
  newBest: () => byId('newbest'),
  unlock: () => byId('unlock'),
  heart: () => byId('heart'),
  /** Barn stops: hens, a creaking weathervane, leaves. */
  cluck: () => [0, 0.11, 0.2].forEach((at, i) => { note(i === 2 ? 'E5' : 'C5', { at, wave: 'triangle', dur: 0.07, to: 'G4', vol: 0.4, lp: 2200, wet: 0.05 }); noise({ at, dur: 0.04, from: 1800, vol: 0.2, wet: 0 }); }),
  /** Sleepy hens, murmuring under you: soft, low, a little irregular. */
  hens: () => [0, 0.16, 0.42, 0.55, 0.9].forEach((at, i) => { note(['A4', 'G4', 'B4', 'G4', 'A4'][i], { at, wave: 'triangle', dur: 0.06, to: 'E4', vol: 0.14, lp: 1400, wet: 0.15 }); noise({ at, dur: 0.03, from: 1400, vol: 0.06, wet: 0 }); }),
  creak: () => note(180, { wave: 'sawtooth', dur: 0.7, to: 240, vol: 0.18, lp: 900, attack: 0.1, wet: 0.3 }),
  rustle: () => noise({ dur: 0.5, from: 4000, to: 2000, vol: 0.3, q: 0.5, wet: 0.2 }),
  /** Clocktower stops: a springy awning, a puff of chimney smoke, the great bell. */
  boing: (n = 0) => note(['D4', 'F#4', 'A4', 'D5'][Math.min(n, 3)], { wave: 'triangle', dur: 0.35, to: ['A4', 'C#5', 'E5', 'A5'][Math.min(n, 3)], vol: 0.45, lp: 2000, wet: 0.2 }),
  splash: () => { noise({ dur: 0.35, from: 3000, to: 900, type: 'bandpass', vol: 0.5, wet: 0.25 }); noise({ at: 0.08, dur: 0.2, from: 5000, to: 2000, type: 'highpass', vol: 0.25, wet: 0.2 }); },
  geyser: () => { noise({ dur: 0.9, from: 300, to: 3200, type: 'bandpass', vol: 0.55, wet: 0.3 }); noise({ at: 0.15, dur: 0.6, from: 4000, to: 1500, type: 'highpass', vol: 0.25, wet: 0.3 }); },
  puff: () => noise({ dur: 0.45, from: 700, to: 250, type: 'lowpass', vol: 0.5, wet: 0.3 }),
  bell: () => { note('G2', { wave: 'bell', dur: 2.6, vol: 0.8, lp: 3000, wet: 0.8 }); note('G3', { wave: 'bell', dur: 2, vol: 0.3, lp: 3000, wet: 0.8 }); },
  /** A boss's signature call when it spots you. */
  bossCall: (id: string) => {
    if (id === 'owl') {
      note('F4', { wave: 'sine', dur: 0.45, to: 'D4', vol: 0.9, lp: 1400, attack: 0.06, wet: 0.7 });
      note('F4', { at: 0.55, wave: 'sine', dur: 0.9, to: 'C4', vol: 0.9, lp: 1400, attack: 0.06, wet: 0.8 });
    } else if (id === 'fox') {
      note('A5', { wave: 'sawtooth', dur: 0.16, to: 'E6', vol: 0.4, lp: 3000 });
      note('C6', { at: 0.22, wave: 'sawtooth', dur: 0.35, to: 'F5', vol: 0.4, lp: 3000, wet: 0.6 });
    } else if (id === 'maestro') {
      chord(['D3', 'F3', 'Ab3', 'B3'], { wave: 'sawtooth', dur: 1.6, vol: 0.5, lp: 1200, attack: 0.05, wet: 0.8 });
    } else if (id === 'octopus') {
      [0, 0.1, 0.18, 0.3, 0.38].forEach((at, i) => note(300 + i * 90, { at, wave: 'sine', dur: 0.12, to: 600 + i * 120, vol: 0.4, wet: 0.5 }));
    } else if (id === 'bear') {
      note('D2', { wave: 'sawtooth', dur: 0.9, to: 'A1', vol: 0.6, lp: 500, attack: 0.08, wet: 0.4 });
      noise({ dur: 0.9, from: 300, type: 'lowpass', vol: 0.5, wet: 0.2 });
    } else {
      noise({ dur: 1.4, from: 1200, to: 200, type: 'lowpass', vol: 0.9, wet: 0.6 });
      note('A1', { wave: 'sawtooth', dur: 1.4, to: 'E1', vol: 0.6, lp: 600, attack: 0.1, wet: 0.6 });
    }
  },
  /** The screen wipe into a boss fight. */
  /** Opera: a ghostly organ chord, a timpani boom, crystal tinkles, organ pipes that play as you hop up them. */
  organ: () => {
    chord(['D3', 'F3', 'A3', 'D4'], { wave: 'square', dur: 2.2, vol: 0.32, lp: 1300, attack: 0.08, wet: 0.8 });
    chord(['D2', 'A2'], { wave: 'sawtooth', dur: 2.2, vol: 0.2, lp: 500, attack: 0.08, wet: 0.7 });
  },
  timpani: () => { drum(0, 65, 1); drum(0.02, 98, 0.6); noise({ dur: 0.4, from: 400, to: 120, type: 'lowpass', vol: 0.5, wet: 0.4 }); },
  tinkle: () => ['E6', 'B6', 'G#6', 'E7', 'C#7'].forEach((n, i) => note(n, { at: i * 0.07 + Math.random() * 0.03, wave: 'bell', dur: 0.6, vol: 0.18, lp: 7000, wet: 0.6 })),
  pipe: (n = 0) => note(['D4', 'F#4', 'A4', 'D5', 'F#5'][Math.min(n, 4)], { wave: 'square', dur: 0.4, vol: 0.28, lp: 1600, attack: 0.03, wet: 0.6 }),
  thud: () => { drum(0, 55, 1); noise({ dur: 0.2, from: 600, to: 150, type: 'lowpass', vol: 0.6 }); },
  /** Sunken Lab: bubbles, a sonar ping, a clam snapping shut, the airlock's hiss. */
  bubbles: () => [0, 0.07, 0.15, 0.2, 0.31].forEach((at, i) => note(500 + i * 140 + Math.random() * 80, { at, wave: 'sine', dur: 0.08, to: 900 + i * 180, vol: 0.22, lp: 3000, wet: 0.35 })),
  sonar: () => { note(1240, { wave: 'sine', dur: 0.9, vol: 0.3, wet: 0.9 }); note(1240, { at: 0.5, wave: 'sine', dur: 0.6, vol: 0.12, wet: 0.9 }); },
  snap: () => { drum(0, 140, 0.9); noise({ dur: 0.12, from: 2600, to: 900, vol: 0.5, wet: 0.2 }); },
  hiss: () => noise({ dur: 0.9, from: 6000, to: 2500, type: 'highpass', vol: 0.4, wet: 0.3 }),
  /** A fight is on: a spiralling-down deedle-doodle run, then a rising sweep into the slash. */
  battle: () => {
    const top = 88; // E6 in midi
    for (let i = 0; i < 20; i++) {
      const base = top - Math.floor(i / 2) * 2;
      const m = i % 2 ? base - 3 : base;
      note(440 * 2 ** ((m - 69) / 12), { at: i * 0.055, wave: 'square', dur: 0.06, vol: 0.18, lp: 3200, wet: 0.1 });
      note(440 * 2 ** ((m - 81) / 12), { at: i * 0.055, wave: 'triangle', dur: 0.06, vol: 0.2, lp: 2000, wet: 0.05 });
    }
    note(110, { at: 1.1, wave: 'sawtooth', dur: 0.45, to: 880, vol: 0.22, lp: 2600, wet: 0.2 });
  },
  wipe: () => { noise({ dur: 0.5, from: 600, to: 5000, vol: 0.5, q: 0.8, wet: 0.2 }); drum(0.5, 90, 1); },
  /** VS slams down. */
  slam: () => { drum(0, 70, 1); noise({ dur: 0.25, from: 2000, to: 300, type: 'lowpass', vol: 0.7 }); chord(['D4', 'A4', 'D5'], { at: 0.02, wave: 'brass', dur: 0.6, vol: 0.5, lp: 2400, wet: 0.4 }); },
  step: () => byId('step'),
  bossHit: () => byId('bosshit'),
  bossLaugh: () => byId('bosslaugh'),
  /** n right in a row: each one a step higher on a pentatonic scale. */
  streak: (n: number) => {
    const scale = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6', 'A6'];
    const top = Math.min(scale.length - 1, Math.max(1, n));
    note(scale[top - 1], { wave: 'marimba', dur: 0.25, vol: 0.8 });
    note(scale[top], { wave: 'marimba', at: 0.07, dur: 0.35, vol: 0.9 });
    if (n >= 5) note(scale[top], { wave: 'bell', at: 0.1, dur: 0.5, vol: 0.25, wet: 0.6 });
  },
  countdown: () => {
    [0, 0.6, 1.2].forEach((at) => note('A4', { wave: 'marimba', at, dur: 0.25, vol: 0.8 }));
    chord(['A5', 'C#6', 'E6'], { wave: 'brass', at: 1.8, dur: 0.6, vol: 0.5, lp: 3000 });
    drum(1.8, 120, 0.8);
  },
  perfect: () => {
    drum(0, 130, 0.8);
    chord(['C5', 'E5', 'G5'], { wave: 'brass', dur: 0.22, vol: 0.55, lp: 3200 });
    chord(['C5', 'E5', 'G5'], { wave: 'brass', at: 0.18, dur: 0.18, vol: 0.5, lp: 3200 });
    chord(['F5', 'A5', 'C6'], { wave: 'brass', at: 0.34, dur: 0.2, vol: 0.55, lp: 3400 });
    chord(['G5', 'C6', 'E6'], { wave: 'brass', at: 0.52, dur: 0.9, vol: 0.65, lp: 3800, wet: 0.5 });
    drum(0.52, 110, 0.9);
    arp(['C7', 'E7', 'G7', 'C8'], 0.05, { at: 0.6, wave: 'bell', dur: 0.8, vol: 0.18, wet: 0.7 });
  },
  bossAppear: () => {
    drum(0, 80, 1);
    drum(0.35, 80, 1);
    drum(0.55, 95, 1);
    note('D3', { wave: 'brass', at: 0.75, dur: 1.2, vol: 0.5, lp: 900, attack: 0.15, wet: 0.6 });
    note('A3', { wave: 'brass', at: 0.75, dur: 1.2, vol: 0.35, lp: 900, attack: 0.15, wet: 0.6 });
  },
  victory: () => {
    [0, 0.15, 0.3].forEach((at) => drum(at, 120, 0.8));
    chord(['C5', 'E5', 'G5'], { wave: 'brass', at: 0.45, dur: 0.3, vol: 0.55, lp: 3000 });
    chord(['D5', 'F5', 'A5'], { wave: 'brass', at: 0.75, dur: 0.3, vol: 0.55, lp: 3000 });
    chord(['E5', 'G5', 'C6'], { wave: 'brass', at: 1.05, dur: 1.4, vol: 0.7, lp: 4000, wet: 0.6 });
    drum(1.05, 90, 1);
    arp(['C6', 'E6', 'G6', 'C7', 'E7', 'G7'], 0.07, { at: 1.15, wave: 'bell', dur: 1, vol: 0.2, wet: 0.7 });
  },
};

/** How a boss sounds when it speaks: a babble of short notes, one per syllable. */
export interface Voice {
  base: number;
  wave: OscillatorType;
  lp: number;
  /** How much the pitch jumps between syllables (0–1). */
  step: number;
  /** Bubbly vibrato (underwater). */
  wobble?: boolean;
  /** A growl of noise under the voice. */
  rumble?: boolean;
}

/** One syllable of a boss's voice. Louder letters (vowels, '!') get a little more. */
export function voiceBlip(v: Voice, ch = 'a') {
  const up = /[!?]/.test(ch) ? 1.25 : /[aeiou]/i.test(ch) ? 1.05 : 1;
  const f = v.base * up * (1 + (Math.random() - 0.5) * v.step);
  note(f, { wave: v.wave, dur: 0.085, vol: 0.38, lp: v.lp, wet: 0.12, to: v.wobble ? f * 1.12 : f * (0.94 + Math.random() * 0.1) });
  if (v.rumble) noise({ dur: 0.09, from: 260, type: 'lowpass', vol: 0.35, wet: 0 });
}

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  try {
    localStorage.setItem(KEY, m ? '1' : '0');
  } catch {
    /* ignore */
  }
}

/**
 * iPhones only allow audio after a real tap (touchend/click, not just touch start).
 * Resume the audio engine and play a silent sound on those to unlock it.
 */
function unlock() {
  // iPhone: play even when the ring/silent switch is on silent (Safari 17+)
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession && nav.audioSession.type !== 'playback') nav.audioSession.type = 'playback';
  } catch {
    /* ignore */
  }
  const c = ac();
  if (!c) return;
  if (c.state !== 'running') void c.resume();
  try {
    const src = c.createBufferSource();
    src.buffer = c.createBuffer(1, 1, 22050);
    src.connect(c.destination);
    src.start(0);
  } catch {
    /* ignore */
  }
}

/** Soft click on every button press, unless the button opts out with data-sfx="off". */
export function installClickSounds() {
  for (const ev of ['touchend', 'click', 'keydown']) document.addEventListener(ev, unlock, { capture: true, passive: true });
  document.addEventListener(
    'pointerdown',
    (e) => {
      const b = (e.target as Element | null)?.closest?.('button');
      if (b && !(b as HTMLButtonElement).disabled && b.getAttribute('data-sfx') !== 'off') sfx.click();
    },
    true,
  );
}
