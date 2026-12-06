import type { DifficultySetting, Level } from './types';

export type CategoryKind = 'map' | 'path' | 'chrono' | 'capitals' | 'trivia';

export interface Category {
  id: string;
  name: string;
  emoji: string;
  kind: CategoryKind;
  map?: string; // map file id
  region?: string; // capitals region filter
  trivia?: string; // the-trivia-api category slug
  chrono?: string; // event set for chronology rounds
  /** Not offered in pickers (kept so older games still display). */
  hidden?: boolean;
}

export const CATEGORIES: Category[] = [
  { id: 'map', name: 'Countries Map', emoji: '🌍', kind: 'map' },
  { id: 'map-us', name: 'US States', emoji: '🦅', kind: 'map', map: 'us-states' },
  { id: 'map-europe', name: 'European Countries', emoji: '🏰', kind: 'map', map: 'europe-countries', hidden: true },
  { id: 'map-world', name: 'World Countries', emoji: '🌍', kind: 'map', map: 'world-countries', hidden: true },
  { id: 'map-africa', name: 'African Countries', emoji: '🦁', kind: 'map', map: 'africa-countries', hidden: true },
  { id: 'map-asia', name: 'Asian Countries', emoji: '🏯', kind: 'map', map: 'asia-countries', hidden: true },
  { id: 'map-americas', name: 'Countries of the Americas', emoji: '🌎', kind: 'map', map: 'americas-countries', hidden: true },
  { id: 'map-rivers', name: 'European Rivers', emoji: '🌊', kind: 'map', map: 'europe-rivers' },
  { id: 'path', name: 'Border Hop', emoji: '🧭', kind: 'path' },
  { id: 'path-europe', name: 'Border Hop: Europe', emoji: '🧭', kind: 'path', hidden: true },
  { id: 'path-africa', name: 'Border Hop: Africa', emoji: '🐘', kind: 'path', hidden: true },
  { id: 'path-asia', name: 'Border Hop: Asia', emoji: '🐉', kind: 'path', hidden: true },
  { id: 'path-americas', name: 'Border Hop: Americas', emoji: '🦙', kind: 'path', hidden: true },
  { id: 'path-world', name: 'Border Hop: World', emoji: '🛤️', kind: 'path', hidden: true },
  { id: 'chr-world', name: 'Chrono: World', emoji: '⏳', kind: 'chrono', chrono: 'world' },
  { id: 'chr-de', name: 'Chrono: Germany', emoji: '🇩🇪', kind: 'chrono', chrono: 'de' },
  { id: 'chr-us', name: 'Chrono: USA', emoji: '🇺🇸', kind: 'chrono', chrono: 'us' },
  { id: 'chr-uk', name: 'Chrono: UK', emoji: '🇬🇧', kind: 'chrono', chrono: 'uk' },
  { id: 'chr-es', name: 'Chrono: Spain', emoji: '🇪🇸', kind: 'chrono', chrono: 'es' },
  { id: 'chr-fr', name: 'Chrono: France', emoji: '🇫🇷', kind: 'chrono', chrono: 'fr' },
  { id: 'cap-world', name: 'Capitals', emoji: '🏛️', kind: 'capitals' },
  { id: 'cap-europe', name: 'European Capitals', emoji: '🗼', kind: 'capitals', region: 'Europe', hidden: true },
  { id: 'cap-asia', name: 'Asian Capitals', emoji: '🏮', kind: 'capitals', region: 'Asia', hidden: true },
  { id: 'cap-africa', name: 'African Capitals', emoji: '🌅', kind: 'capitals', region: 'Africa', hidden: true },
  { id: 'cap-americas', name: 'Capitals of the Americas', emoji: '🗽', kind: 'capitals', region: 'Americas', hidden: true },
  { id: 'tr-general', name: 'General Knowledge', emoji: '💡', kind: 'trivia', trivia: 'general_knowledge' },
  { id: 'tr-science', name: 'Science', emoji: '🔬', kind: 'trivia', trivia: 'science' },
  { id: 'tr-history', name: 'History', emoji: '📜', kind: 'trivia', trivia: 'history' },
  { id: 'tr-geography', name: 'Geography', emoji: '🗺️', kind: 'trivia', trivia: 'geography' },
  { id: 'tr-film', name: 'Film & TV', emoji: '🎬', kind: 'trivia', trivia: 'film_and_tv' },
  { id: 'tr-music', name: 'Music', emoji: '🎵', kind: 'trivia', trivia: 'music' },
  { id: 'tr-sport', name: 'Sport & Leisure', emoji: '⚽', kind: 'trivia', trivia: 'sport_and_leisure' },
  { id: 'tr-arts', name: 'Arts & Literature', emoji: '🎨', kind: 'trivia', trivia: 'arts_and_literature' },
  { id: 'tr-food', name: 'Food & Drink', emoji: '🍕', kind: 'trivia', trivia: 'food_and_drink' },
  { id: 'tr-society', name: 'Society & Culture', emoji: '🎭', kind: 'trivia', trivia: 'society_and_culture' },
  { id: 'tr-mix', name: 'Trivia Mix', emoji: '🎲', kind: 'trivia', hidden: true },
];

/** Categories players can choose. */
export const PICKABLE = CATEGORIES.filter((c) => !c.hidden);

export const catById = (id: string) => CATEGORIES.find((c) => c.id === id)!;

/** Groups for category pickers. */
export const CATEGORY_GROUPS: { kind: CategoryKind; title: string }[] = [
  { kind: 'map', title: '🗺️ Maps' },
  { kind: 'path', title: '🧭 Border Hop' },
  { kind: 'chrono', title: '⏳ Chrono order' },
  { kind: 'capitals', title: '🏛️ Capitals' },
  { kind: 'trivia', title: '💡 Trivia' },
];

export const LEVELS: Level[] = [1, 2, 3, 4, 5, 6];
export const LEVEL_NAMES: Record<Level, string> = { 1: 'Bronze', 2: 'Silver', 3: 'Gold', 4: 'Platinum', 5: 'Diamond', 6: 'Champion' };
export const LEVEL_ICONS: Record<Level, string> = { 1: '🥉', 2: '🥈', 3: '🥇', 4: '💠', 5: '💎', 6: '👑' };

export const ROUNDS_PER_MATCH = 3;
export const OFFER_SIZE = 5;

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 5 random categories, at least 2 of them map quizzes. */
export function randomOffer(): string[] {
  const maps = shuffle(PICKABLE.filter((c) => c.kind === 'map')).slice(0, 2);
  const rest = shuffle(PICKABLE.filter((c) => !maps.includes(c))).slice(0, OFFER_SIZE - 2);
  return shuffle([...maps, ...rest]).map((c) => c.id);
}

/** Match formats: random starting categories, then each player picks some. */
export interface Format {
  id: 'fair' | 'short' | 'long';
  label: string;
  presets: number;
  picks: number;
}
export const FORMATS: Format[] = [
  { id: 'fair', label: 'Fair · 4 rounds', presets: 0, picks: 2 },
  { id: 'short', label: 'Short · 3 rounds', presets: 1, picks: 1 },
  { id: 'long', label: 'Long · 5 rounds', presets: 3, picks: 1 },
];
export const roundsFor = (presets: number, picks = 1) => presets + 2 * picks;

/** Random starting categories; with 3, at least one is a map. */
export function randomPresets(n: number): string[] {
  if (n <= 0) return [];
  if (n === 1) return [shuffle(PICKABLE)[0].id];
  const map = shuffle(PICKABLE.filter((c) => c.kind === 'map'))[0];
  const rest = shuffle(PICKABLE.filter((c) => c !== map)).slice(0, n - 1);
  return shuffle([map, ...rest]).map((c) => c.id);
}

/** Rising difficulty climbs two levels over the match, however many rounds it has. */
export function levelForRound(setting: DifficultySetting, round: number, total = 3): Level {
  if (setting.kind === 'fixed') return setting.level;
  const step = total <= 1 ? 0 : Math.floor((round * 2) / (total - 1) + 0.25);
  return Math.min(6, setting.start + step) as Level;
}

export function describeDifficulty(s: DifficultySetting): string {
  if (s.kind === 'fixed') return `${LEVEL_ICONS[s.level]} ${LEVEL_NAMES[s.level]}`;
  return `Rising: ${LEVEL_NAMES[s.start as Level]} → ${LEVEL_NAMES[Math.min(6, s.start + 2) as Level]}`;
}
