export type Level = 1 | 2 | 3 | 4;

export type DifficultySetting =
  | { kind: 'fixed'; level: Level }
  | { kind: 'rising'; start: 1 | 2 };

export interface ChoiceQuestion {
  text: string;
  options: string[];
  answer: number;
}

export type RoundSpec =
  | {
      type: 'map-type' | 'map-locate';
      category: string;
      level: Level;
      map: string;
      items: string[];
      timeLimit: number;
    }
  | {
      type: 'choice';
      category: string;
      level: Level;
      questions: ChoiceQuestion[];
      perQuestion: number;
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
      puzzles: PathPuzzle[];
      timeLimit: number;
    };

export interface PathPuzzle {
  from: string;
  to: string;
  /** Guesses allowed (shortest route + spare). */
  guesses: number;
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
  settings: { difficulty: DifficultySetting; seenAt?: number; presets?: number; picks?: number };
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
  aliases: string[];
  tier: Level;
  d: string;
  c: [number, number];
  dot?: [number, number];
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
