export type Level = 1 | 2 | 3 | 4 | 5 | 6;

export type DifficultySetting =
  | { kind: 'fixed'; level: Level }
  | { kind: 'rising'; start: 1 | 2 | 3 | 4 };

export interface ChoiceQuestion {
  text: string;
  options: string[];
  answer: number;
  /** Trivia bank id: the text is shown in each player's own language. */
  t?: string;
  /** Option order: o[i] = index in the bank's [right, wrong, wrong, wrong]. */
  o?: number[];
  /** Capitals question: country id, reversed ("X is the capital of…"), option country ids. */
  cap?: { id: string; rev: boolean; opts: string[] };
  /** Trivia theme (mixes are asked in blocks of 2–3 per theme). */
  th?: string;
  /** Odd One Out bank id (texts shown in each player's language). */
  odd?: string;
  /** Explanation shown after answering. */
  why?: string;
  /** A nudge that fades in halfway through the clock (Odd One Out). */
  hint?: string;
  /** Image quiz bank id (pictures are added when the round is shown). */
  pic?: string;
  /** The four pictures, in option order (not stored). */
  pics?: import('./images').ImgOpt[];
  /** One of the newer banks (True or False, Quote, Higher or Lower, Flags, Logos, Zoom, Who am I?). */
  bk?: import('./banks').BankRef;
  /** A picture above the question (flag, logo, zoom). */
  img?: string;
  /** Zoom: the picture starts very close and zooms out while the clock runs. */
  zoom?: boolean;
  /** Who am I?: clues, hardest first; one more appears as the clock runs. */
  clues?: string[];
}

/** One Cascade step: name n answers from a set. */
export interface CascadeStep {
  set: string;
  n: number;
}

/** Music round question: a clip id and four clip ids to choose from. */
export interface MusicQuestion {
  clip: string;
  opts: string[];
  answer: number;
}

export type RoundSpec =
  | {
      /** Close Call: guess each item's number on a slider (sets from numbers.json). */
      type: 'number';
      category: string;
      level: Level;
      items: { set: string; id: string }[];
      perItem: number;
    }
  | {
      /** Rank it: put five items of a set in order (most first). */
      type: 'rank';
      category: string;
      level: Level;
      sets: { set: string; ids: string[] }[];
      perSet: number;
    }
  | {
      /** Pairs: match four left items to their right items. idx = pair indexes in the bank set. */
      type: 'pairs';
      category: string;
      level: Level;
      sets: { id: string; idx: number[] }[];
      perSet: number;
    }
  | {
      /** Guess the year of each event on a slider. ranges[i] = slider [min, max]; tol[i] = years that still count as right. */
      type: 'year';
      category: string;
      level: Level;
      events: string[];
      ranges: [number, number][];
      tol: number[];
      perEvent: number;
    }
  | {
      /** Two events: tap the one that happened first. */
      type: 'first';
      category: string;
      level: Level;
      pairs: [string, string][];
      perPair: number;
    }
  | {
      /** Hear a few seconds of a song or soundtrack, pick what it is. */
      type: 'music';
      category: string;
      level: Level;
      questions: MusicQuestion[];
      /** Seconds of music, seconds to answer. */
      snippet: number;
      perQuestion: number;
    }
  | {
      /** Name 1, then 2, … answers: each step one set from the bank. */
      type: 'cascade';
      category: string;
      level: Level;
      steps: CascadeStep[];
      /** Seconds per step: base + perAnswer × n. */
      base: number;
      perAnswer: number;
    }
  | {
      type: 'map-type' | 'map-locate';
      category: string;
      level: Level;
      map: string;
      region?: string;
      items: string[];
      timeLimit: number;
    }
  | {
      type: 'choice';
      category: string;
      level: Level;
      region?: string;
      questions: ChoiceQuestion[];
      perQuestion: number;
      /** sudden: the first wrong answer ends the round. blitz: answer as many as you can in `blitzTime` seconds. */
      mode?: 'sudden' | 'blitz';
      blitzTime?: number;
      /** Answers that count as a perfect round (sudden death / blitz), for the rating. */
      target?: number;
    }
  | {
      /** Put events in chronological order. events[0] starts on the timeline. */
      type: 'chrono';
      category: string;
      level: Level;
      events: string[];
      perCard: number;
    }
  | {
      /** Connect two countries through neighbouring countries. */
      type: 'path';
      category: string;
      level: Level;
      map: string;
      /** Name of the area the routes are in, e.g. "Hindu Kush". */
      region?: string;
      puzzles: PathPuzzle[];
      timeLimit: number;
    };

export interface PathPuzzle {
  from: string;
  to: string;
  /** Guesses allowed (shortest route + spare). */
  guesses: number;
  /** The task: a key like "@h:hannibal" / "@f:mixed:3" (older games: plain text). */
  story?: string;
  /** Map and area of this route (older games: the round's map). */
  map?: string;
  region?: string;
  /** The story is a real historical journey. */
  history?: boolean;
  /** A country the route may not pass through. */
  avoid?: string;
  /** Blind map: only start, goal and guesses are drawn. */
  blind?: boolean;
}

export interface ChronoEvent {
  id: string;
  set: string;
  year: number;
  tier: 1 | 2 | 3;
  title: string;
  sub: string;
  img: string | null;
  approx?: boolean;
  /** German and Spanish [title, subtitle]. */
  tr?: { de?: [string, string]; es?: [string, string] };
}

export interface RoundResult {
  /** 'ready' is only used under the "ready" key, before the veto phase. */
  status: 'started' | 'done' | 'ready';
  score: number;
  correct: number;
  total: number;
  errors: number;
  timeUsed: number;
  gaveUp?: boolean;
  /** Multiple choice: right or wrong per question (co-op adds these up as a team). */
  per?: boolean[];
  /** Under the "ready" key: the player's generation, so duel questions fit both. */
  gen?: import('./era').Gen;
}

export type Results = Record<string, RoundResult>;

export interface Player {
  id: string;
  name: string;
  name_key: string;
  created_at?: string;
  last_seen?: string;
}

export interface GameRow {
  id: string;
  created_at?: string;
  host_id: string;
  host_name: string;
  guest_id: string | null;
  guest_name: string | null;
  /** seenAt: last heartbeat (ms) from the host's lobby; 0 once they leave it. */
  /** presets: how many random categories the match starts with (each player then adds one). */
  /** picks: categories each player adds (stored comma-separated in host_veto / guest_veto). */
  /** mode: 'arcade' = fixed mix of games with a trivia veto; otherwise the classic pick-your-categories duel. */
  settings: {
    difficulty: DifficultySetting;
    seenAt?: number;
    presets?: number;
    picks?: number;
    mode?: 'arcade' | 'custom' | 'adventure';
    /** Played as a team: one score for both. */
    coop?: boolean;
    /** Co-op Adventure: the lair it's played in. */
    adv?: { level: Level };
  };
  offered: string[];
  host_veto: string | null;
  guest_veto: string | null;
  rounds: RoundSpec[] | null;
  host_results: Results;
  guest_results: Results;
}

export interface MapItem {
  id: string;
  name: string;
  /** German / Spanish display names; a missing language means the English name is used. */
  names?: { de?: string; es?: string };
  aliases: string[];
  tier: Level;
  d: string;
  c: [number, number];
  dot?: [number, number];
  /** Exclave that doesn't count in Border Hop (Russia: Kaliningrad). */
  ex?: string;
}

export interface MapData {
  id: string;
  title: string;
  kind: 'area' | 'line';
  w: number;
  h: number;
  base: string;
  baseLines?: string;
  items: MapItem[];
}

export type MapSpec = Extract<RoundSpec, { type: 'map-type' | 'map-locate' }>;
export type ChronoSpec = Extract<RoundSpec, { type: 'chrono' }>;
export type PathSpec = Extract<RoundSpec, { type: 'path' }>;
export type ChoiceSpec = Extract<RoundSpec, { type: 'choice' }>;
